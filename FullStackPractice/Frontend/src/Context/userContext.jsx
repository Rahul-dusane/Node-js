import {createContext, useContext, useState} from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const userContext = createContext();

export function UserProvider({children}){
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchUsers = async () => {
        setLoading(true);
        setError(null);
        try{
            const response = await axios.get(`${API_URL}/read`);
            setUsers(response.data);
        }catch(err){
            setError(err.response?.data?.error || err.message);
        }finally{
            setLoading(false);
        }
    };

    const createUser = async (formData) => {
        setLoading(true);
        setError(null);

        try{
            const response = await axios.post(`${API_URL}/create`,formData);
            setUsers((prev) => [...prev, response.data]);
        }catch(err){
            setError(err.response?.data?.error || err.message);
        }finally{
            setLoading(false);
        }
    };

    const updateUser = async (name, replace) => {
        setLoading(true);
        setError(null);
        try{
            const response = await axios.put(`${API_URL}/update`,{name,replace});
            setUsers((prev) => prev.map((u) => (u._id === response.data?._id ? response.data : u)));
        }catch(err){
            setError(err.response?.data?.error || err.message);
        }finally{
            setLoading(false);
        }
    }

    const deleteUser = async (id) => {
    setLoading(true);
    setError(null);
    try {
      await axios.delete(`${API_URL}/delete/${id}`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <userContext.Provider
      value={{ users, loading, error, fetchUsers, createUser, updateUser, deleteUser }}
    >
      {children}
    </userContext.Provider>
  );
}

export const useUsers = () => useContext(userContext);