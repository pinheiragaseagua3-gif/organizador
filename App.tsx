
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Task } from './types';
import { TASK_COLORS, COOKIE_NAME } from './constants';
import { PlusIcon, TrashIcon, SortIcon } from './components/Icons';

// --- Cookie Helper Functions ---
const getTasksFromCookie = (): Task[] => {
  const cookie = document.cookie.split('; ').find(row => row.startsWith(`${COOKIE_NAME}=`));
  if (!cookie) return [];
  try {
    const value = cookie.split('=')[1];
    return JSON.parse(decodeURIComponent(value));
  } catch (error) {
    console.error("Failed to parse tasks from cookie:", error);
    return [];
  }
};

const saveTasksToCookie = (tasks: Task[]) => {
  const jsonValue = JSON.stringify(tasks);
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(jsonValue)};expires=${date.toUTCString()};path=/;SameSite=Lax`;
};

// --- Category Autocomplete Input Component ---
interface CategoryInputProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSuggestionClick: (category: string) => void;
  allCategories: string[];
  placeholder: string;
  className?: string;
}

const CategoryInput: React.FC<CategoryInputProps> = ({ value, onChange, onSuggestionClick, allCategories, placeholder, className }) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredSuggestions = useMemo(() =>
    value ? allCategories.filter(c => c.toLowerCase().startsWith(value.toLowerCase()) && c.toLowerCase() !== value.toLowerCase()) : [],
    [value, allCategories]
  );
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={containerRef}>
      <input
        type="text"
        value={value}
        onChange={onChange}
        onFocus={() => setShowSuggestions(true)}
        placeholder={placeholder}
        className={className}
      />
      {showSuggestions && filteredSuggestions.length > 0 && (
        <ul className="absolute z-10 w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md mt-1 shadow-lg max-h-40 overflow-y-auto">
          {filteredSuggestions.map(cat => (
            <li
              key={cat}
              onClick={() => {
                onSuggestionClick(cat);
                setShowSuggestions(false);
              }}
              className="px-3 py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-600"
            >
              {cat}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};


// --- Add Task Form Component ---
interface AddTaskFormProps {
  onAddTask: (text: string, category: string) => void;
  allCategories: string[];
}
const AddTaskForm: React.FC<AddTaskFormProps> = ({ onAddTask, allCategories }) => {
    const [text, setText] = useState('');
    const [category, setCategory] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (text.trim()) {
            onAddTask(text.trim(), category.trim() || 'General');
            setText('');
            setCategory('');
        }
    };
    
    return (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-center gap-2 p-4 bg-slate-100 dark:bg-slate-800/50 rounded-lg">
            <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="New task description..."
                className="w-full sm:flex-grow px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
            />
            <CategoryInput
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                onSuggestionClick={setCategory}
                allCategories={allCategories}
                placeholder="Category (e.g., Work)"
                className="w-full sm:w-48 px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
            />
            <button type="submit" className="w-full sm:w-auto flex justify-center items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-semibold rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-slate-900 transition shrink-0">
                <PlusIcon className="h-5 w-5" />
                Add Task
            </button>
        </form>
    );
};

// --- Task Item Component ---
interface TaskItemProps {
  task: Task;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onDelete: (id: string) => void;
  allCategories: string[];
}
const TaskItem: React.FC<TaskItemProps> = ({ task, onUpdate, onDelete, allCategories }) => {
    const [isEditingText, setIsEditingText] = useState(false);
    const [editText, setEditText] = useState(task.text);
    const [isEditingCategory, setIsEditingCategory] = useState(false);
    const [editCategory, setEditCategory] = useState(task.category);
    const textInputRef = useRef<HTMLInputElement>(null);
    const categoryInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isEditingText && textInputRef.current) {
            textInputRef.current.focus();
        }
    }, [isEditingText]);
    
    useEffect(() => {
        if (isEditingCategory && categoryInputRef.current) {
            categoryInputRef.current.focus();
        }
    }, [isEditingCategory]);

    const handleTextSave = () => {
        if (editText.trim()) {
            onUpdate(task.id, { text: editText.trim() });
        }
        setIsEditingText(false);
    };

    const handleCategorySave = () => {
        onUpdate(task.id, { category: editCategory.trim() || 'General' });
        setIsEditingCategory(false);
    };

    const handleColorChange = () => {
        const currentIndex = TASK_COLORS.indexOf(task.color);
        const nextIndex = (currentIndex + 1) % TASK_COLORS.length;
        onUpdate(task.id, { color: TASK_COLORS[nextIndex] });
    };

    return (
        <li className={`flex items-center gap-3 p-3 rounded-lg shadow-sm transition-all duration-300 ${task.color}`}>
            <input
                type="checkbox"
                checked={task.completed}
                onChange={() => onUpdate(task.id, { completed: !task.completed })}
                className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
            />
            <div className="flex-grow">
                {isEditingText ? (
                    <input
                        ref={textInputRef}
                        type="text"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onBlur={handleTextSave}
                        onKeyDown={(e) => e.key === 'Enter' && handleTextSave()}
                        className="w-full bg-transparent p-0 border-b border-indigo-500 focus:outline-none"
                    />
                ) : (
                    <p
                        onClick={() => setIsEditingText(true)}
                        className={`cursor-pointer ${task.completed ? 'line-through text-slate-500 dark:text-slate-400' : ''}`}
                    >
                        {task.text}
                    </p>
                )}
                 {isEditingCategory ? (
                    <div className="w-1/2 mt-1">
                      <CategoryInput
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        onSuggestionClick={(cat) => {
                          setEditCategory(cat);
                          onUpdate(task.id, { category: cat });
                          setIsEditingCategory(false);
                        }}
                        allCategories={allCategories}
                        placeholder="Category"
                        className="w-full bg-transparent text-xs p-0 border-b border-indigo-500 focus:outline-none"
                      />
                    </div>
                ) : (
                    <span onClick={() => setIsEditingCategory(true)} className="text-xs text-slate-500 dark:text-slate-400 bg-black/5 dark:bg-white/10 px-2 py-0.5 rounded-full cursor-pointer hover:bg-black/10 dark:hover:bg-white/20">
                        {task.category}
                    </span>
                )}
            </div>

            <button onClick={handleColorChange} className="h-6 w-6 rounded border border-slate-300 dark:border-slate-600 shrink-0 focus:outline-none focus:ring-2 focus:ring-indigo-500" style={{ backgroundColor: task.color.split(' ')[0] === 'bg-white' ? '#ffffff' : task.color.split(' ')[0] === 'dark:bg-slate-800' ? '#1e293b' : undefined }} title="Change color">
                <span className={`block h-full w-full ${task.color}`}></span>
            </button>
            <button onClick={() => onDelete(task.id)} className="text-slate-400 hover:text-rose-500 transition shrink-0" title="Delete task">
                <TrashIcon />
            </button>
        </li>
    );
};


// --- Main App Component ---
export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sortOrder, setSortOrder] = useState<'category' | 'default'>('default');

  useEffect(() => {
    setTasks(getTasksFromCookie());
  }, []);

  useEffect(() => {
    if (tasks.length > 0 || getTasksFromCookie().length > 0) {
        saveTasksToCookie(tasks);
    }
  }, [tasks]);
  
  const handleAddTask = useCallback((text: string, category: string) => {
      const newTask: Task = {
        id: crypto.randomUUID(),
        text,
        category,
        completed: false,
        color: TASK_COLORS[0],
      };
      setTasks(prevTasks => [...prevTasks, newTask]);
  }, []);

  const handleUpdateTask = useCallback((id: string, updates: Partial<Task>) => {
      setTasks(prevTasks =>
        prevTasks.map(task => (task.id === id ? { ...task, ...updates } : task))
      );
  }, []);

  const handleDeleteTask = useCallback((id: string) => {
      setTasks(prevTasks => prevTasks.filter(task => task.id !== id));
  }, []);

  const uniqueCategories = useMemo(() => {
    const categories = new Set(tasks.map(t => t.category));
    return Array.from(categories);
  }, [tasks]);

  const sortedTasks = useMemo(() => {
      const tasksCopy = [...tasks];
      if (sortOrder === 'category') {
          return tasksCopy.sort((a, b) => a.category.localeCompare(b.category));
      }
      return tasksCopy;
  }, [tasks, sortOrder]);
  
  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'default' ? 'category' : 'default');
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto bg-white dark:bg-slate-800 rounded-xl shadow-2xl ring-1 ring-black/5">
        <header className="p-6 border-b border-slate-200 dark:border-slate-700">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Task Organizer</h1>
            <p className="mt-1 text-slate-500 dark:text-slate-400">Your personal space to get things done.</p>
        </header>
        
        <main className="p-6 space-y-6">
            <AddTaskForm onAddTask={handleAddTask} allCategories={uniqueCategories} />
            
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">Your Tasks</h2>
                <button 
                  onClick={toggleSortOrder}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                >
                  <SortIcon />
                  Sort: {sortOrder === 'category' ? 'By Category' : 'Default'}
                </button>
            </div>

            {sortedTasks.length > 0 ? (
                <ul className="space-y-3">
                    {sortedTasks.map(task => (
                        <TaskItem
                            key={task.id}
                            task={task}
                            onUpdate={handleUpdateTask}
                            onDelete={handleDeleteTask}
                            allCategories={uniqueCategories}
                        />
                    ))}
                </ul>
            ) : (
                <div className="text-center py-10 px-6 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300">All clear!</h3>
                    <p className="mt-1 text-slate-500 dark:text-slate-400">You have no tasks. Add one above to get started.</p>
                </div>
            )}
        </main>
      </div>
       <footer className="text-center mt-8 text-sm text-slate-500 dark:text-slate-400">
          <p>Built with React & Tailwind CSS. Your tasks are saved locally in cookies.</p>
        </footer>
    </div>
  );
}
