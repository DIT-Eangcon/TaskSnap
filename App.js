import React, { useState, useEffect } from 'react';
import { 
  NavigationContainer 
} from '@react-navigation/native';
import { 
  createBottomTabNavigator 
} from '@react-navigation/bottom-tabs';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  FlatList, 
  StyleSheet, 
  ScrollView,
  Alert,
  SafeAreaView,
  StatusBar
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Tab = createBottomTabNavigator();

// ============ STORAGE UTILITIES ============
const TASKS_KEY = '@tasks';

const saveTasks = async (tasks) => {
  try {
    await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error('Error saving tasks:', error);
  }
};

const loadTasks = async () => {
  try {
    const data = await AsyncStorage.getItem(TASKS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error loading tasks:', error);
    return [];
  }
};

// ============ CUSTOM HOOK ============
const useTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks().then(data => {
      setTasks(data);
      setLoading(false);
    });
  }, []);

  const addTask = async (title) => {
    if (!title || !title.trim()) return false;
    const newTask = {
      id: Date.now().toString(),
      title: title.trim(),
      createdAt: new Date().toISOString(),
      isDone: false,
      postponedCount: 0,
    };
    const updated = [newTask, ...tasks];
    setTasks(updated);
    await saveTasks(updated);
    return true;
  };

  const toggleTask = async (id) => {
    const updated = tasks.map(task =>
      task.id === id ? { ...task, isDone: !task.isDone } : task
    );
    setTasks(updated);
    await saveTasks(updated);
  };

  const postponeTask = async (id) => {
    const updated = tasks.map(task =>
      task.id === id ? { ...task, postponedCount: task.postponedCount + 1 } : task
    );
    setTasks(updated);
    await saveTasks(updated);
  };

  const deleteTask = async (id) => {
    const updated = tasks.filter(task => task.id !== id);
    setTasks(updated);
    await saveTasks(updated);
  };

  const clearAllTasks = async () => {
    setTasks([]);
    await saveTasks([]);
  };

  return { tasks, loading, addTask, toggleTask, postponeTask, deleteTask, clearAllTasks };
};

// ============ TASK ITEM COMPONENT ============
const TaskItem = ({ task, onToggle, onPostpone, onDelete }) => {
  const getPostponeEmoji = (count) => {
    if (count >= 5) return '🔥';
    if (count >= 3) return '😅';
    if (count >= 1) return '⏳';
    return '✅';
  };

  return (
    <View style={[styles.taskContainer, task.isDone && styles.doneContainer]}>
      <TouchableOpacity onPress={() => onToggle(task.id)} style={styles.checkbox}>
        <Text style={styles.checkboxText}>{task.isDone ? '✅' : '⬜'}</Text>
      </TouchableOpacity>
      
      <Text style={[styles.taskTitle, task.isDone && styles.doneText]}>
        {task.title}
      </Text>
      
      <View style={styles.taskActions}>
        <TouchableOpacity 
          style={styles.postponeBtn} 
          onPress={() => onPostpone(task.id)}
        >
          <Text style={styles.postponeText}>
            {getPostponeEmoji(task.postponedCount)} +1
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.deleteBtn} 
          onPress={() => onDelete(task.id)}
        >
          <Text style={styles.deleteText}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ============ VOICE INPUT COMPONENT ============
const VoiceInput = ({ onTaskAdded }) => {
  const [isListening, setIsListening] = useState(false);

  const startListening = () => {
    setIsListening(true);
    Alert.alert(
      '🎤 Speak Your Task',
      'Type your task (voice recognition in Expo Go is limited)',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => setIsListening(false),
        },
        {
          text: 'Add Task',
          onPress: () => {
            Alert.prompt(
              'Enter Task',
              'Type your task:',
              [
                {
                  text: 'Cancel',
                  style: 'cancel',
                  onPress: () => setIsListening(false),
                },
                {
                  text: 'Add',
                  onPress: (text) => {
                    if (text && text.trim()) {
                      onTaskAdded(text.trim());
                    }
                    setIsListening(false);
                  },
                },
              ],
              'plain-text',
              '',
              'default'
            );
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <TouchableOpacity style={styles.voiceButton} onPress={startListening}>
      <Text style={styles.voiceButtonText}>🎤 Voice Input</Text>
    </TouchableOpacity>
  );
};

// ============ HOME SCREEN ============
const HomeScreen = () => {
  const [input, setInput] = useState('');
  const { tasks, loading, addTask, toggleTask, postponeTask, deleteTask } = useTasks();

  const handleAddTask = async (title) => {
    const success = await addTask(title);
    if (success) {
      setInput('');
    }
  };

  const pendingTasks = tasks.filter(t => !t.isDone);
  const completedTasks = tasks.filter(t => t.isDone);
  const procrastinationScore = pendingTasks.reduce((sum, t) => sum + t.postponedCount, 0);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading tasks...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7FA" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>🦥 TaskSnap</Text>
          <Text style={styles.subtitle}>For the Lazy Genius</Text>
          
          <View style={styles.scoreCard}>
            <Text style={styles.scoreText}>📊 Procrastination Score: {procrastinationScore}</Text>
            {procrastinationScore > 10 && (
              <Text style={styles.warningText}>🔥 You're on fire! (Not in a good way)</Text>
            )}
            {procrastinationScore > 5 && procrastinationScore <= 10 && (
              <Text style={styles.moderateText}>⏳ Getting there... Time to act!</Text>
            )}
            {procrastinationScore === 0 && pendingTasks.length > 0 && (
              <Text style={styles.goodText}>🌟 No procrastination! Keep it up!</Text>
            )}
            {pendingTasks.length === 0 && tasks.length > 0 && (
              <Text style={styles.goodText}>🎉 All tasks completed! Great job!</Text>
            )}
            <Text style={styles.taskCount}>📌 Pending: {pendingTasks.length} tasks</Text>
            <Text style={styles.taskCount}>✅ Completed: {completedTasks.length} tasks</Text>
          </View>
        </View>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Type a task..."
            placeholderTextColor="#999"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => handleAddTask(input)}
            returnKeyType="done"
          />
          <TouchableOpacity 
            style={styles.addBtn} 
            onPress={() => handleAddTask(input)}
          >
            <Text style={styles.addBtnText}>➕</Text>
          </TouchableOpacity>
        </View>

        <VoiceInput onTaskAdded={handleAddTask} />

        <TouchableOpacity 
          style={styles.laterBtn} 
          onPress={() => {
            const firstPending = pendingTasks[0];
            if (firstPending) {
              postponeTask(firstPending.id);
              Alert.alert('⏰ Postponed!', 'Task moved to tomorrow... maybe.');
            } else if (tasks.length === 0) {
              Alert.alert('📝', 'No tasks to postpone. Add a task first!');
            } else {
              Alert.alert('🎉', 'No pending tasks! You\'re done!');
            }
          }}
        >
          <Text style={styles.laterBtnText}>⏰ I'll Do It Later</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>📋 Pending Tasks</Text>
        {pendingTasks.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>🎉 No pending tasks! You're free!</Text>
          </View>
        ) : (
          <FlatList
            data={pendingTasks}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <TaskItem
                task={item}
                onToggle={toggleTask}
                onPostpone={postponeTask}
                onDelete={deleteTask}
              />
            )}
            scrollEnabled={false}
          />
        )}

        <Text style={styles.sectionTitle}>✅ Completed Tasks</Text>
        {completedTasks.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No completed tasks yet. Start working!</Text>
          </View>
        ) : (
          <FlatList
            data={completedTasks}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <TaskItem
                task={item}
                onToggle={toggleTask}
                onPostpone={postponeTask}
                onDelete={deleteTask}
              />
            )}
            scrollEnabled={false}
          />
        )}
        <View style={styles.footer} />
      </ScrollView>
    </SafeAreaView>
  );
};

// ============ HISTORY SCREEN ============
const HistoryScreen = () => {
  const { tasks, clearAllTasks } = useTasks();
  const doneTasks = tasks.filter(t => t.isDone);
  const pendingTasks = tasks.filter(t => !t.isDone);
  const totalPostponed = tasks.reduce((sum, t) => sum + t.postponedCount, 0);

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Tasks',
      'Are you sure you want to delete all tasks?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete All', 
          style: 'destructive',
          onPress: () => {
            clearAllTasks();
            Alert.alert('✅', 'All tasks cleared!');
          }
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7FA" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.historyTitle}>📊 History Dashboard</Text>
        
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{tasks.length}</Text>
            <Text style={styles.statLabel}>Total Tasks</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{doneTasks.length}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{pendingTasks.length}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{totalPostponed}</Text>
            <Text style={styles.statLabel}>Total Postponed</Text>
          </View>
        </View>

        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>📈 Progress</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { 
              width: tasks.length > 0 ? `${(doneTasks.length / tasks.length) * 100}%` : '0%' 
            }]} />
          </View>
          <Text style={styles.progressText}>
            {tasks.length > 0 ? Math.round((doneTasks.length / tasks.length) * 100) : 0}% Complete
          </Text>
        </View>

        <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll}>
          <Text style={styles.clearBtnText}>🗑️ Clear All Tasks</Text>
        </TouchableOpacity>

        <Text style={styles.historySubtitle}>✅ Completed Tasks</Text>
        {doneTasks.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No completed tasks yet</Text>
          </View>
        ) : (
          doneTasks.map(task => (
            <View key={task.id} style={styles.historyItem}>
              <Text style={styles.historyTask}>✅ {task.title}</Text>
              <Text style={styles.historyMeta}>
                Postponed: {task.postponedCount} times
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// ============ SETTINGS SCREEN ============
const SettingsScreen = () => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7FA" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.historyTitle}>⚙️ Settings</Text>
        
        <View style={styles.settingsCard}>
          <Text style={styles.settingsTitle}>📱 About TaskSnap</Text>
          <Text style={styles.settingsText}>
            TaskSnap is designed for lazy people who want to get things done 
            with minimum effort. Just speak or tap!
          </Text>
        </View>

        <View style={styles.settingsCard}>
          <Text style={styles.settingsTitle}>✨ Features</Text>
          <Text style={styles.settingsText}>✅ Voice input (type or speak)</Text>
          <Text style={styles.settingsText}>✅ One-tap postpone</Text>
          <Text style={styles.settingsText}>✅ Procrastination tracker</Text>
          <Text style={styles.settingsText}>✅ Local storage (no internet)</Text>
          <Text style={styles.settingsText}>✅ Simple & clean UI</Text>
          <Text style={styles.settingsText}>✅ History dashboard</Text>
          <Text style={styles.settingsText}>✅ Progress tracking</Text>
        </View>

        <View style={styles.settingsCard}>
          <Text style={styles.settingsTitle}>📦 Version Info</Text>
          <Text style={styles.settingsText}>Version: 1.0.0</Text>
          <Text style={styles.settingsText}>SDK: 54</Text>
          <Text style={styles.settingsText}>Expo: Latest</Text>
        </View>

        <View style={styles.settingsCard}>
          <Text style={styles.settingsTitle}>💡 Tips</Text>
          <Text style={styles.settingsText}>• Use voice input for quick tasks</Text>
          <Text style={styles.settingsText}>• Tap "I'll Do It Later" to postpone</Text>
          <Text style={styles.settingsText}>• Check your procrastination score</Text>
          <Text style={styles.settingsText}>• Track progress in History tab</Text>
        </View>

        <View style={styles.settingsCard}>
          <Text style={styles.settingsTitle}>🙏 Credits</Text>
          <Text style={styles.settingsText}>Made with ❤️ for lazy people</Text>
          <Text style={styles.settingsText}>📱 Padayon!</Text>
        </View>

        <View style={styles.footer} />
      </ScrollView>
    </SafeAreaView>
  );
};

// ============ NAVIGATION ============
const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let emoji = '📋';
            if (route.name === 'Home') emoji = '🏠';
            else if (route.name === 'History') emoji = '📊';
            else if (route.name === 'Settings') emoji = '⚙️';
            return <Text style={{ fontSize: 24 }}>{emoji}</Text>;
          },
          tabBarActiveTintColor: '#4A90E2',
          tabBarInactiveTintColor: '#95A5A6',
          tabBarStyle: {
            backgroundColor: 'white',
            borderTopWidth: 1,
            borderTopColor: '#E0E0E0',
            paddingBottom: 5,
            paddingTop: 5,
            height: 60,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '500',
          },
          headerShown: false,
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="History" component={HistoryScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

// ============ MAIN APP ============
export default function App() {
  return <AppNavigator />;
}

// ============ STYLES ============
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
    padding: 20,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#7F8C8D',
  },
  header: {
    marginBottom: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  subtitle: {
    fontSize: 16,
    color: '#7F8C8D',
    marginTop: 4,
  },
  scoreCard: {
    backgroundColor: '#FFF3E0',
    padding: 15,
    borderRadius: 12,
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#FFE0B2',
  },
  scoreText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#E67E22',
  },
  warningText: {
    color: '#E74C3C',
    marginTop: 5,
    fontWeight: 'bold',
  },
  moderateText: {
    color: '#F39C12',
    marginTop: 5,
  },
  goodText: {
    color: '#27AE60',
    marginTop: 5,
    fontWeight: 'bold',
  },
  taskCount: {
    color: '#7F8C8D',
    marginTop: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    marginBottom: 10,
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    fontSize: 16,
  },
  addBtn: {
    backgroundColor: '#2ECC71',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  addBtnText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  voiceButton: {
    backgroundColor: '#4A90E2',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 10,
  },
  voiceButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  laterBtn: {
    backgroundColor: '#F39C12',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 10,
  },
  laterBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    color: '#2C3E50',
  },
  taskContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginVertical: 5,
    backgroundColor: 'white',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  doneContainer: {
    backgroundColor: '#E8F5E9',
  },
  checkbox: {
    marginRight: 12,
  },
  checkboxText: {
    fontSize: 20,
  },
  taskTitle: {
    flex: 1,
    fontSize: 16,
    color: '#2C3E50',
  },
  doneText: {
    textDecorationLine: 'line-through',
    color: '#95A5A6',
  },
  taskActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postponeBtn: {
    marginRight: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FFF3E0',
    borderRadius: 6,
  },
  postponeText: {
    fontSize: 14,
    color: '#E67E22',
  },
  deleteBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  deleteText: {
    fontSize: 18,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    color: '#95A5A6',
    fontSize: 16,
  },
  footer: {
    height: 40,
  },
  historyTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 20,
    marginTop: 10,
  },
  historySubtitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginTop: 20,
    marginBottom: 10,
  },
  statsCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
    minWidth: '45%',
    padding: 10,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  statLabel: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 4,
  },
  progressCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    marginVertical: 10,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 10,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2ECC71',
    borderRadius: 5,
  },
  progressText: {
    marginTop: 5,
    color: '#7F8C8D',
    fontSize: 14,
  },
  clearBtn: {
    backgroundColor: '#E74C3C',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 10,
  },
  clearBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  historyItem: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginVertical: 5,
  },
  historyTask: {
    fontSize: 16,
    color: '#2C3E50',
  },
  historyMeta: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 4,
  },
  settingsCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginVertical: 10,
  },
  settingsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 10,
  },
  settingsText: {
    fontSize: 16,
    color: '#34495E',
    lineHeight: 24,
    marginVertical: 3,
  },
});