import { User, UserData, Subject, Topic, MockTestScore, StudyTask } from '../types';
import { INITIAL_SYLLABUS } from '../constants';

const API_URL = '/api'; // Proxied to localhost:5000

// Helper for auth headers
const getHeaders = () => {
    const user = JSON.parse(localStorage.getItem('bankprep_current_user') || '{}');
    const token = user.token;
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
};

export const api = {
    auth: {
        login: async (credentials: any) => {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(credentials)
            });
            if (!res.ok) throw new Error((await res.json()).error);
            return res.json();
        },
        signup: async (userData: any) => {
            const res = await fetch(`${API_URL}/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            if (!res.ok) throw new Error((await res.json()).error);
            return res.json();
        }
    },
    data: {
        getUserData: async () => {
            const res = await fetch(`${API_URL}/data/userdata`, { headers: getHeaders() });
            if (!res.ok) throw new Error('Failed to fetch data');
            return res.json();
        },
        initializeSyllabus: async () => {
            const res = await fetch(`${API_URL}/data/initialize-syllabus`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({ initialSyllabus: INITIAL_SYLLABUS })
            });
            return res.json();
        },
        updateTopic: async (id: string, updates: Partial<Topic>) => {
            const res = await fetch(`${API_URL}/data/topics/${id}`, {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(updates)
            });
            return res.json();
        },
        deleteTopic: async (id: string) => {
            const res = await fetch(`${API_URL}/data/topics/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });
            if (!res.ok) throw new Error('Failed to delete topic');
            return res.json();
        },
        deleteSubject: async (id: string) => {
            const res = await fetch(`${API_URL}/data/subjects/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });
            if (!res.ok) throw new Error('Failed to delete subject');
            return res.json();
        },
        addTask: async (title: string, date: string) => {
            const res = await fetch(`${API_URL}/data/tasks`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({ title, date })
            });
            return res.json();
        },
        toggleTask: async (id: string, completed: boolean) => {
            const res = await fetch(`${API_URL}/data/tasks/${id}`, {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify({ completed })
            });
            return res.json();
        },
        addScore: async (score: any) => {
            const res = await fetch(`${API_URL}/data/scores`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(score)
            });
            return res.json();
        }
    }
};
