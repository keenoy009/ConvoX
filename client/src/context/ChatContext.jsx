import { useContext, useEffect, useReducer, useState } from "react";
import toast from "react-hot-toast";
import { AuthContext, ChatContext } from "./contexts";

function showError(error) {
    if (error.code !== "ERR_CANCELED") toast.error(error.response?.data?.message || error.message);
}

export function ChatProvider({ children }) {
    const { socket, axios, authUser } = useContext(AuthContext);
    const [users, setUsers] = useState([]);
    const [selectedId, select] = useState(null);
    const [history, setHistory] = useState({ id: null, messages: [] });
    const [unseenMessages, setUnseenMessages] = useState({});
    const [usersVersion, refreshUsers] = useReducer(n => n + 1, 0);
    const [historyVersion, refreshHistory] = useReducer(n => n + 1, 0);
    const selectedUser = users.find(user => user._id === selectedId);
    const myId = authUser._id;

    useEffect(() => {
        const controller = new AbortController();
        axios.get("/api/messages/users", { signal: controller.signal }).then(({ data }) => {
            setUsers(data.users);
            setUnseenMessages(data.unseenMessages);
        }).catch(showError);
        return () => controller.abort();
    }, [axios, usersVersion]);

    useEffect(() => {
        if (!selectedId) return;
        const controller = new AbortController();
        axios.get(`/api/messages/${selectedId}`, { signal: controller.signal }).then(({ data }) => {
            setHistory({ id: selectedId, messages: data.messages });
            setUnseenMessages(previous => ({ ...previous, [selectedId]: 0 }));
        }).catch(showError);
        return () => controller.abort();
    }, [axios, selectedId, historyVersion]);

    useEffect(() => {
        function sync() {
            refreshUsers();
            refreshHistory();
        }
        function onChange({ senderId, receiverId }) {
            const peer = senderId === myId ? receiverId : senderId;
            if (peer === selectedId) refreshHistory();
            refreshUsers();
        }
        socket.on("connect", sync);
        socket.on("usersChanged", refreshUsers);
        socket.on("newMessage", onChange);
        socket.on("conversationChanged", onChange);
        return () => {
            socket.off("connect", sync);
            socket.off("usersChanged", refreshUsers);
            socket.off("newMessage", onChange);
            socket.off("conversationChanged", onChange);
        };
    }, [socket, selectedId, myId]);

    async function mutate(request, notice) {
        try {
            const { data } = await request;
            if (!data.success) throw new Error(data.message);
            refreshHistory();
            refreshUsers();
            if (notice) toast.success(notice);
            return true;
        } catch (error) {
            showError(error);
            return false;
        }
    }

    const value = {
        users, selectedUser, unseenMessages,
        messages: history.id === selectedId ? history.messages : [],
        setSelectedUser: user => select(user?._id ?? null),
        sendMessage: body => mutate(axios.post(`/api/messages/send/${selectedId}`, body)),
        deleteMessage: id => mutate(axios.delete(`/api/messages/delete-message/${id}`), "Message deleted"),
        deleteChat: id => mutate(axios.delete(`/api/messages/delete/${id}`), "Chat deleted"),
    };
    return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
