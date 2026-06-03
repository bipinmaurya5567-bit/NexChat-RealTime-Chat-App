import React, { useEffect, useState, useRef } from "react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import { LoggedUser } from "../../App";
import { ActiveConversation } from "../ChatShell/ChatShell";
import CreateGroupModal from "../CreateGroupModal/CreateGroupModal";
import "./Sidebar.css";

type Tab = "users" | "groups";

interface OnlineMap { [uid: string]: boolean }

interface Props {
  currentUser: LoggedUser;
  onLogout: () => void;
  activeConversation: ActiveConversation | null;
  onSelectConversation: (c: ActiveConversation) => void;
}

function getInitials(name?: string | null): string {
  if (!name?.trim()) return "?";
  return name.trim().split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
}

const Sidebar: React.FC<Props> = ({ currentUser, onLogout, activeConversation, onSelectConversation }) => {
  const [tab, setTab] = useState<Tab>("users");
  const [users, setUsers] = useState<CometChat.User[]>([]);
  const [groups, setGroups] = useState<CometChat.Group[]>([]);
  const [search, setSearch] = useState("");
  const [onlineMap, setOnlineMap] = useState<OnlineMap>({});
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const listenerKey = useRef("sidebar-presence-" + Date.now());

  // Fetch users
  useEffect(() => {
    setLoadingUsers(true);
    const req = new CometChat.UsersRequestBuilder().setLimit(50).build();
    req.fetchNext()
      .then((list) => {
        setUsers(list);
        const map: OnlineMap = {};
        list.forEach((u) => { map[u.getUid()] = u.getStatus() === "online"; });
        setOnlineMap((prev) => ({ ...prev, ...map }));
      })
      .finally(() => setLoadingUsers(false));
  }, []);

  // Fetch groups
  useEffect(() => {
    setLoadingGroups(true);
    const req = new CometChat.GroupsRequestBuilder().setLimit(50).build();
    req.fetchNext()
      .then(setGroups)
      .finally(() => setLoadingGroups(false));
  }, []);

  // Presence listener
  useEffect(() => {
    const lKey = listenerKey.current;
    CometChat.addUserListener(
      lKey,
      new CometChat.UserListener({
        onUserOnline: (u: CometChat.User) => {
          setOnlineMap((prev) => ({ ...prev, [u.getUid()]: true }));
        },
        onUserOffline: (u: CometChat.User) => {
          setOnlineMap((prev) => ({ ...prev, [u.getUid()]: false }));
        },
      })
    );
    return () => CometChat.removeUserListener(lKey);
  }, []);

  // Group listener for real-time join/add updates
  useEffect(() => {
    const lKey = "sidebar-group-listener-" + Date.now();
    CometChat.addGroupListener(
      lKey,
      new CometChat.GroupListener({
        onGroupMemberJoined: (message: any, joinedUser: CometChat.User, joinedGroup: CometChat.Group) => {
          if (joinedUser.getUid() === currentUser.uid) {
            setGroups((prev) =>
              prev.map((g) => {
                if (g.getGuid() === joinedGroup.getGuid()) {
                  const patched = Object.create(Object.getPrototypeOf(g));
                  Object.assign(patched, g, { hasJoined: true });
                  return patched;
                }
                return g;
              })
            );
          }
        },
        onMemberAddedToGroup: (message: any, userAdded: CometChat.User, userAddedBy: CometChat.User, userAddedIn: CometChat.Group) => {
          if (userAdded.getUid() === currentUser.uid) {
            setGroups((prev) => {
              if (prev.some((g) => g.getGuid() === userAddedIn.getGuid())) {
                return prev.map((g) => {
                  if (g.getGuid() === userAddedIn.getGuid()) {
                    const patched = Object.create(Object.getPrototypeOf(g));
                    Object.assign(patched, g, { hasJoined: true });
                    return patched;
                  }
                  return g;
                });
              } else {
                const patched = Object.create(Object.getPrototypeOf(userAddedIn));
                Object.assign(patched, userAddedIn, { hasJoined: true });
                return [patched, ...prev];
              }
            });
          }
        }
      })
    );
    return () => CometChat.removeGroupListener(lKey);
  }, [currentUser.uid]);

  const filteredUsers = users.filter(
    (u) => u.getUid() !== currentUser.uid &&
      u.getName().toLowerCase().includes(search.toLowerCase())
  );
  const filteredGroups = groups.filter((g) =>
    g.getName().toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateGroup = () => {
    setIsModalOpen(true);
  };

  const handleOnCreateGroup = async (name: string, selectedUserIds: string[]) => {
    const guid = "group_" + Date.now();
    const group = new CometChat.Group(guid, name, CometChat.GROUP_TYPE.PUBLIC, "");
    const membersList = selectedUserIds.map((uid) =>
      new CometChat.GroupMember(uid, CometChat.GROUP_MEMBER_SCOPE.PARTICIPANT)
    );
    try {
      const created = await CometChat.createGroupWithMembers(group, membersList, []);
      const patched = Object.create(Object.getPrototypeOf(created));
      Object.assign(patched, created, { hasJoined: true });
      setGroups((prev) => [patched, ...prev]);
      onSelectConversation({ id: patched.getGuid(), name: patched.getName(), type: "group" });
      setTab("groups");
    } catch (e: any) {
      throw e;
    }
  };

  return (
    <div className="sidebar">
      {/* Header */}
      <div className="sidebar-header">
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {currentUser.avatar
              ? <img src={currentUser.avatar} alt={currentUser.name} />
              : getInitials(currentUser.name)}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-username">{currentUser.name}</div>
            <div className="sidebar-status">
              <span>●</span> Online
            </div>
          </div>
          <button className="logout-btn" onClick={onLogout} title="Logout" aria-label="Log out">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
        <div className="sidebar-search">
          <span className="search-icon">🔍</span>
          <input
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="sidebar-tabs">
        <button className={`tab-btn ${tab === "users" ? "active" : ""}`} onClick={() => setTab("users")}>
          👤 Users
        </button>
        <button className={`tab-btn ${tab === "groups" ? "active" : ""}`} onClick={() => setTab("groups")}>
          👥 Groups
        </button>
      </div>

      {/* List */}
      <div className="sidebar-list">
        {tab === "users" && (
          loadingUsers
            ? <div className="sidebar-loading"><div className="spinner" /><span>Loading users…</span></div>
            : filteredUsers.length === 0
              ? <div className="sidebar-empty"><span className="sidebar-empty-icon">👤</span><span>No users found</span></div>
              : filteredUsers.map((u) => {
                const isOnline = onlineMap[u.getUid()] ?? false;
                const isActive = activeConversation?.id === u.getUid();
                const avatarUrl = u.getAvatar?.() ?? null;
                return (
                  <div
                    key={u.getUid()}
                    className={`sidebar-item ${isActive ? "active" : ""}`}
                    onClick={() => onSelectConversation({
                      id: u.getUid(),
                      name: u.getName() ?? u.getUid(),
                      avatar: avatarUrl ?? undefined,
                      type: "user"
                    })}
                  >
                    <div className="item-avatar">
                      {avatarUrl
                        ? <img src={avatarUrl} alt={u.getName()} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                        : getInitials(u.getName())}
                      <span className={`presence-dot ${isOnline ? "online" : "offline"}`} />
                    </div>
                    <div className="item-info">
                      <div className="item-name">{u.getName() ?? u.getUid()}</div>
                      <div className={`item-sub ${isOnline ? "online" : ""}`}>
                        {isOnline ? "● Online" : "○ Offline"}
                      </div>
                    </div>
                  </div>
                );
              })
        )}

        {tab === "groups" && (
          <>
            <button className="create-group-btn" onClick={handleCreateGroup}>
              <span>➕</span> Create new group
            </button>
            {loadingGroups
              ? <div className="sidebar-loading"><div className="spinner" /><span>Loading groups…</span></div>
              : filteredGroups.length === 0
                ? <div className="sidebar-empty"><span className="sidebar-empty-icon">👥</span><span>No groups found</span></div>
                : filteredGroups.map((g) => {
                  const isActive = activeConversation?.id === g.getGuid();
                  return (
                    <div
                      key={g.getGuid()}
                      className={`sidebar-item ${isActive ? "active" : ""}`}
                      onClick={() => onSelectConversation({ id: g.getGuid(), name: g.getName(), type: "group" })}
                    >
                      <div className="item-avatar">
                        <span className="group-icon">👥</span>
                      </div>
                      <div className="item-info">
                        <div className="item-name">{g.getName()}</div>
                        <div className="item-sub">{g.getMembersCount()} members</div>
                      </div>
                    </div>
                  );
                })}
          </>
        )}
      </div>

      <CreateGroupModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        users={users}
        onCreateGroup={handleOnCreateGroup}
      />
    </div>
  );
};

export default Sidebar;
