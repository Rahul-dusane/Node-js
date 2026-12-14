import { useEffect, useState } from "react";
import "./App.css";
import { useUsers } from "./Context/userContext.jsx";

function App() {
  const { users, loading, error, fetchUsers, createUser, updateUser, deleteUser } = useUsers();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await createUser({ name, email });
    setName("");
    setEmail("");
  };

  const startEdit = (user) => {
    setEditingId(user._id);
    setEditName(user.name);
  };

  const handleUpdate = async (oldName) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    await updateUser(oldName, trimmed);
    setEditingId(null);
    setEditName("");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-gray-100 p-6">
      <div className="bg-white p-6 rounded-lg shadow w-80">
        <h2 className="text-xl font-bold mb-4 text-center">Create User Form</h2>

        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-3">
            <label className="text-sm font-medium">
              Name:
              <input
                type="text"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full border border-gray-300 rounded px-3 py-1.5 mt-1 focus:outline-none focus:border-blue-500"
              />
            </label>

            <label className="text-sm font-medium">
              Email:
              <input
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full border border-gray-300 rounded px-3 py-1.5 mt-1 focus:outline-none focus:border-blue-500"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white py-2 rounded mt-2 hover:bg-blue-700 cursor-pointer disabled:opacity-50"
            >
              {loading ? "Saving..." : "Submit"}
            </button>
          </div>
        </form>

        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </div>

      <div className="bg-white p-4 rounded-lg shadow w-80">
        <h3 className="font-semibold mb-2">Users</h3>
        {users.map((u) => (
          <div key={u._id} className="flex justify-between items-center gap-2 py-2 border-b text-sm">
            {editingId === u._id ? (
              <div className="flex items-center gap-2 w-full">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 min-w-0 border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => handleUpdate(u.name)}
                  disabled={loading}
                  className="text-green-600 hover:text-green-800 font-medium cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="text-gray-500 hover:text-gray-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <div className="min-w-0">
                  <p className="font-medium truncate">{u.name}</p>
                  <p className="text-gray-500 truncate">{u.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(u)}
                    title="Update"
                    aria-label="Update user"
                    className="text-blue-600 hover:text-blue-800 p-1 rounded hover:bg-blue-50 cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteUser(u._id)}
                    title="Delete"
                    aria-label="Delete user"
                    className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;