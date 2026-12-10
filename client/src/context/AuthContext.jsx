import { useState, useEffect } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import { AuthContext } from "./contexts";

const backendUrl = import.meta.env.VITE_BACKEND_URL || undefined;
const api = axios.create({ baseURL: backendUrl, timeout: 20000 });
api.interceptors.request.use(config => {
    const token = localStorage.getItem("token");
    if (token) config.headers.token = token;
    return config;
});

export function AuthProvider({ children }) {
    const [authUser, setAuthUser] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));
    const [socket] = useState(() => io(backendUrl, {
        autoConnect: false,
        auth: callback => callback({ token: localStorage.getItem("token") }),
    }));
    const userId = authUser?._id;

    useEffect(() => {
        if (!localStorage.getItem("token")) return;
        const controller = new AbortController();
        api.get("/api/auth/check", { signal: controller.signal }).then(({ data }) => {
            if (data.success) setAuthUser(data.user);
            else localStorage.removeItem("token");
        }).catch(error => {
            if (controller.signal.aborted) return;
            if (error.response?.status === 401) localStorage.removeItem("token");
            else toast.error("Could not reach the chat server.");
        }).finally(() => {
            if (!controller.signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (!userId) return;
        const clearOnline = () => setOnlineUsers([]);
        socket.on("getOnlineUsers", setOnlineUsers);
        socket.on("disconnect", clearOnline);
        socket.connect();
        return () => {
            socket.off("getOnlineUsers", setOnlineUsers);
            socket.off("disconnect", clearOnline);
            socket.disconnect();
        };
    }, [socket, userId]);

    async function login(action, credentials) {
        try {
            const { data } = await api.post(`/api/auth/${action}`, credentials);
            if (!data.success) throw new Error(data.message);
            localStorage.setItem("token", data.token);
            setAuthUser(data.user);
            toast.success(data.message);
            return true;
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
            return false;
        }
    }

    function logout() {
        localStorage.removeItem("token");
        setAuthUser(null);
        setOnlineUsers([]);
        toast.success("Logged out successfully");
    }

    async function updateProfile(updates) {
        try {
            const { data } = await api.put("/api/auth/update-profile", updates);
            if (!data.success) throw new Error(data.message);
            setAuthUser(data.user);
            toast.success("Profile updated");
            return true;
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
            return false;
        }
    }

    return <AuthContext.Provider value={{ axios: api, authUser, onlineUsers, socket, login, logout, updateProfile, loading }}>
        {children}
    </AuthContext.Provider>;
}
