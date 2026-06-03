import React, { useState } from "react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import "./CreateGroupModal.css";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  users: CometChat.User[];
  onCreateGroup: (name: string, uids: string[]) => Promise<void>;
}

function getInitials(name?: string | null): string {
  if (!name?.trim()) return "?";
  return name.trim().split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
}

const CreateGroupModal: React.FC<Props> = ({ isOpen, onClose, users, onCreateGroup }) => {
  const [groupName, setGroupName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const filteredUsers = users.filter((u) =>
    u.getName().toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleUser = (uid: string) => {
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    setLoading(true);
    try {
      await onCreateGroup(groupName.trim(), selectedUids);
      setGroupName("");
      setSelectedUids([]);
      onClose();
    } catch (err: any) {
      alert(err?.message || "Failed to create group.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Create New Group</h3>
          <button className="close-x-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label htmlFor="group-name-input">Group Name</label>
            <input
              id="group-name-input"
              type="text"
              placeholder="e.g. Project Alpha"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              maxLength={40}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Select Members ({selectedUids.length} selected)</label>
            <div className="modal-search">
              <span className="modal-search-icon">🔍</span>
              <input
                type="text"
                placeholder="Search users to invite…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="modal-user-list">
              {filteredUsers.length === 0 ? (
                <div className="modal-empty-state">No users found</div>
              ) : (
                filteredUsers.map((u) => {
                  const isChecked = selectedUids.includes(u.getUid());
                  const avatarUrl = u.getAvatar() ?? null;
                  return (
                    <div
                      key={u.getUid()}
                      className={`modal-user-item ${isChecked ? "selected" : ""}`}
                      onClick={() => toggleUser(u.getUid())}
                    >
                      <div className="modal-user-avatar">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt={u.getName()} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                        ) : (
                          getInitials(u.getName())
                        )}
                      </div>
                      <div className="modal-user-info">
                        <span className="modal-user-name">{u.getName()}</span>
                        <span className="modal-user-status">
                          {u.getStatus() === "online" ? "● Online" : "○ Offline"}
                        </span>
                      </div>
                      <div className="modal-checkbox-wrapper">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // toggling is handled by item click
                          className="modal-custom-checkbox"
                        />
                        <span className="checkmark" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="modal-btn-cancel"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="modal-btn-create"
              disabled={loading || !groupName.trim()}
            >
              {loading ? <div className="btn-spinner" /> : "Create Group"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateGroupModal;
