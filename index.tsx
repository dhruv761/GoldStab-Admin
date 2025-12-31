import { GoogleGenAI } from "@google/genai";

// --- MOCK DATA ---
const mockUsers = [
  { id: 1, name: 'Admin User', email: 'admin@goldstab.com', password: 'admin', role: 'admin', location: 'Head Office', region: 'National' },
  { id: 2, name: 'John Doe', email: 'john@goldstab.com', password: 'password', role: 'member', location: 'Mumbai', region: 'West' },
  { id: 3, name: 'Jane Smith', email: 'jane@goldstab.com', password: 'password', role: 'member', location: 'Delhi', region: 'North' },
  { id: 4, name: 'Peter Jones', email: 'peter@goldstab.com', password: 'password', role: 'member', location: 'Chennai', region: 'South' },
  { id: 5, name: 'Amit Kumar', email: 'amit@goldstab.com', password: 'password', role: 'member', location: 'Kolkata', region: 'East' },
  { id: 6, name: 'Priya Sharma', email: 'priya@goldstab.com', password: 'password', role: 'member', location: 'Bengaluru', region: 'South' },
];

const categories = {
    "Product Lines": ["Footwear", "Leather Cloth", "Paint", "Films", "Fiber", "Foam Board", "Wire", "PVC Pipes"],
    "Corporate": ["General", "Finance", "HR"],
    "Social Welfare": ["General"],
};

const mockAnnouncements = [
  { id: 6, title: 'Community Blood Donation Drive', content: 'Join us for our annual blood donation drive on August 1st at the Head Office. Your contribution can save lives.', author: 'Admin User', date: '2024-07-22', category: 'Social Welfare', subCategory: 'General' },
  { id: 1, title: 'Annual General Meeting 2024', content: 'The Annual General Meeting will be held virtually on August 15th. All members are requested to attend. A detailed agenda will be shared shortly.', author: 'Admin User', date: '2024-07-20', category: 'Corporate', subCategory: 'General' },
  { id: 2, title: 'New Regional Head for North Zone', content: 'We are pleased to announce Mr. Vikram Singh as the new Regional Head for the North Zone. Please join us in welcoming him.', author: 'Admin User', date: '2024-07-18', category: 'Corporate', subCategory: 'HR' },
  { id: 3, title: 'Q2 Performance Review', content: 'The quarterly performance review for Q2 is now available on the portal. Members can log in to view the detailed report.', author: 'Admin User', date: '2024-07-15', category: 'Corporate', subCategory: 'Finance' },
  { id: 4, title: 'Innovations in PVC Pipe Manufacturing', content: 'We are excited to announce new sustainable manufacturing processes for our PVC Pipe division.', author: 'Admin User', date: '2024-07-12', category: 'Product Lines', subCategory: 'PVC Pipes' },
  { id: 5, title: 'Enhanced Durability for Footwear Adhesives', content: 'Our R&D team has developed a new formula for footwear adhesives, increasing bond strength by 20%.', author: 'Admin User', date: '2024-07-10', category: 'Product Lines', subCategory: 'Footwear' },
];

const mockEvents = [
    { id: 1, title: 'Virtual Conference: Future of Gold', date: '2024-08-05', time: '10:00 AM - 1:00 PM', description: 'A virtual conference featuring industry experts discussing the future trends in the gold market.'},
    { id: 2, title: 'West Region Members Meetup', date: '2024-08-12', time: '6:00 PM', description: 'An informal meetup for all members from the West region.'}
];

const mockConversations = [
  {
    id: 'support',
    name: 'Member Support',
    // All users can talk to support, so we check for current user's ID dynamically
    participants: [1, 2, 3, 4, 5, 6, 'support-agent'],
    type: 'support',
    avatarIcon: 'support_agent'
  },
  {
    id: 'conv-123',
    participants: [2, 3, 4], // John, Jane, Peter
    type: 'group',
    name: 'West & South Team Sync'
  },
];

const mockMessages = {
  'support': [
    {
      id: 1,
      senderId: 'support-agent',
      text: 'Hello! Welcome to GoldStab Member Support. How can I assist you today?',
      timestamp: new Date(Date.now() - 60000 * 5).toISOString()
    },
  ],
  'conv-123': [
    { id: 1, senderId: 2, text: 'Hey everyone, how is the Q3 planning for our regions going?', timestamp: new Date(Date.now() - 60000 * 10).toISOString() },
    { id: 2, senderId: 4, text: 'Going well! We have some new initiatives for Chennai.', timestamp: new Date(Date.now() - 60000 * 8).toISOString() },
    { id: 3, senderId: 3, text: 'Great. I will share the North zone updates by EOD.', timestamp: new Date(Date.now() - 60000 * 7).toISOString() },
  ]
};


// --- API INITIALIZATION ---
let ai;
try {
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
} catch (error)
{
    console.error("Failed to initialize GoogleGenAI", error);
}


// --- STATE MANAGEMENT ---
const state = {
  currentUser: null,
  currentView: 'login', // login, home, announcements, members, calendar, messages, admin
  isLoading: false,
  messages: mockMessages,
  conversations: mockConversations,
  activeChatId: null,
  messagesView: 'chat', // 'chat' or 'new'
  isAiTyping: false,
  // Local state for new message UI
  newMessageRecipients: [],
};

// --- DOM ELEMENTS ---
const root = document.getElementById('root');

// --- HELPERS ---
const getInitials = (name) => name.split(' ').map(n => n[0]).join('').toUpperCase();
const scrollToBottom = (element) => {
    if (element) {
        element.scrollTop = element.scrollHeight;
    }
}
const getUserById = (id) => mockUsers.find(u => u.id === id);


// --- RENDER FUNCTIONS ---
const render = () => {
  root.innerHTML = '';
  if (state.currentView === 'login') {
    root.innerHTML = renderLogin();
  } else {
    root.innerHTML = renderAppShell();
    renderPageContent();
  }
  attachEventListeners();
};

const renderLogin = () => {
  return `
    <div class="login-container">
      <div class="login-form">
        <h1>GoldStab <span class="highlight">Community</span></h1>
        <p>Private portal for members</p>
        <form id="login-form">
          <div class="form-group">
            <label for="email">Email</label>
            <input type="email" id="email" class="form-control" required value="admin@goldstab.com">
          </div>
          <div class="form-group">
            <label for="password">Password</label>
            <input type="password" id="password" class="form-control" required value="admin">
          </div>
          <button type="submit" class="btn btn-primary">Login</button>
        </form>
      </div>
    </div>
  `;
};

const renderAppShell = () => {
    const user = state.currentUser;
    if (!user) return renderLogin();

    return `
    <div class="app-container">
      <nav class="sidebar">
        <div class="sidebar-header">
            <span class="material-icons sidebar-logo">verified</span>
            <span class="sidebar-title">GoldStab</span>
        </div>
        <ul class="nav-menu">
          <li class="nav-item"><a href="#announcements" class="${state.currentView === 'announcements' ? 'active' : ''}"><span class="material-icons">campaign</span>Announcements</a></li>
          <li class="nav-item"><a href="#members" class="${state.currentView === 'members' ? 'active' : ''}"><span class="material-icons">groups</span>Members</a></li>
          <li class="nav-item"><a href="#calendar" class="${state.currentView === 'calendar' ? 'active' : ''}"><span class="material-icons">event</span>Calendar</a></li>
          <li class="nav-item"><a href="#messages" class="${state.currentView === 'messages' ? 'active' : ''}"><span class="material-icons">chat</span>Messages</a></li>
          ${user.role === 'admin' ? `<li class="nav-item"><a href="#admin" class="${state.currentView === 'admin' ? 'active' : ''}"><span class="material-icons">admin_panel_settings</span>Admin Dashboard</a></li>` : ''}
        </ul>
        <div class="user-profile">
            <div class="avatar">${getInitials(user.name)}</div>
            <div class="user-info">
                <h4>${user.name}</h4>
                <p>${user.role}</p>
            </div>
        </div>
      </nav>
      <main class="main-content" id="page-content">
        <!-- Page content will be rendered here -->
      </main>
    </div>
  `;
};

const renderPageContent = () => {
    const contentEl = document.getElementById('page-content');
    if (!contentEl) return;

    let content = '';
    switch(state.currentView) {
        case 'announcements':
            content = renderAnnouncements();
            break;
        case 'members':
            content = renderMembers();
            break;
        case 'calendar':
            content = renderCalendar();
            break;
        case 'messages':
            content = renderMessages();
            break;
        case 'admin':
            content = renderAdminDashboard();
            break;
        default:
            content = `
                <div class="page-header">
                    <h2>Page not found</h2>
                    <p>The requested page does not exist.</p>
                </div>
            `;
    }
    contentEl.innerHTML = content;
    attachPageSpecificEventListeners();
};

const renderAnnouncementsList = () => {
    const searchInput = document.getElementById('search-input') as HTMLInputElement;
    const categoryFilter = document.getElementById('category-filter') as HTMLSelectElement;
    const subCategoryFilter = document.getElementById('sub-category-filter') as HTMLSelectElement;
    const listEl = document.getElementById('announcements-list');

    if (!listEl) return;

    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
    const selectedCategory = categoryFilter ? categoryFilter.value : 'all';
    const selectedSubCategory = subCategoryFilter ? subCategoryFilter.value : 'all';

    const filteredAnnouncements = mockAnnouncements.filter(ann => {
        const matchesSearch = searchTerm === '' || ann.title.toLowerCase().includes(searchTerm) || ann.content.toLowerCase().includes(searchTerm);
        const matchesCategory = selectedCategory === 'all' || ann.category === selectedCategory;
        const matchesSubCategory = selectedSubCategory === 'all' || ann.subCategory === selectedSubCategory;
        return matchesSearch && matchesCategory && matchesSubCategory;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const listHtml = filteredAnnouncements.length > 0 ? filteredAnnouncements.map(ann => `
        <div class="card announcement-card">
            <div class="announcement-header">
                <h3>${ann.title}</h3>
                <div class="announcement-tags">
                    <span class="tag tag-category">${ann.category}</span>
                    <span class="tag tag-subcategory">${ann.subCategory}</span>
                </div>
            </div>
            <div class="announcement-meta">
                By <strong>${ann.author}</strong> on ${new Date(ann.date).toLocaleDateString()}
            </div>
            <p class="announcement-content">${ann.content}</p>
            <div class="announcement-actions">
                <button class="action-btn" aria-label="Like announcement">
                    <span class="material-icons">thumb_up</span>
                    <span>Like</span>
                </button>
                <button class="action-btn" aria-label="Share announcement">
                    <span class="material-icons">share</span>
                    <span>Share</span>
                </button>
            </div>
        </div>
    `).join('') : `<div class="card"><p>No announcements found matching your criteria.</p></div>`;

    listEl.innerHTML = listHtml;
};

const renderAnnouncements = () => {
    return `
        <div class="page-header">
            <h2>Announcements</h2>
            <p>Latest updates and news from the community admin.</p>
        </div>
        <div class="search-bar">
            <input type="text" placeholder="Search announcements..." id="search-input" class="form-control">
            <button><span class="material-icons">search</span></button>
        </div>
        <div class="filter-container">
             <div class="form-group">
                <label for="category-filter">Category</label>
                <select id="category-filter" class="form-control">
                    <option value="all">All Categories</option>
                    ${Object.keys(categories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label for="sub-category-filter">Sub-Category</label>
                <select id="sub-category-filter" class="form-control">
                    <option value="all">All Sub-Categories</option>
                </select>
            </div>
        </div>
        <div id="announcements-list">
            <!-- Announcments will be rendered here by renderAnnouncementsList -->
        </div>
    `;
};

const renderMemberList = (members) => {
    if (members.length === 0) {
        return `<div class="card"><p>No members found matching your search.</p></div>`;
    }
    return members.map(member => `
        <div class="card member-card">
            <div class="avatar">${getInitials(member.name)}</div>
            <div class="member-info">
                <h4>${member.name}</h4>
                <p class="location"><span class="material-icons">location_on</span> ${member.location}, ${member.region}</p>
            </div>
        </div>
    `).join('');
};

const renderMembers = () => {
    const members = mockUsers.filter(u => u.role === 'member');
    return `
        <div class="page-header">
            <h2>Community Members</h2>
            <p>Connect with other members from across all regions.</p>
        </div>
        <div class="search-bar">
            <input type="text" placeholder="Search members by name, location, or region..." id="member-search-input" class="form-control">
            <button><span class="material-icons">search</span></button>
        </div>
        <div id="members-list" class="members-grid">
            ${renderMemberList(members)}
        </div>
    `;
};

const renderCalendar = () => {
    const user = state.currentUser;
    // Sort events by date
    const sortedEvents = [...mockEvents].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return `
        <div class="page-header">
            <h2>Events Calendar</h2>
            <p>Stay updated with community events and meetings.</p>
        </div>

        ${user.role === 'admin' ? `
        <div class="admin-section">
            <h3>Add New Event</h3>
            <div class="card">
                <form id="new-event-form">
                    <div class="form-group">
                        <label for="event-title">Event Title</label>
                        <input type="text" id="event-title" class="form-control" required>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="event-date">Date</label>
                            <input type="date" id="event-date" class="form-control" required>
                        </div>
                        <div class="form-group">
                            <label for="event-time">Time</label>
                            <input type="time" id="event-time" class="form-control" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="event-description">Description</label>
                        <textarea id="event-description" class="form-control" required></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary">Add Event</button>
                </form>
            </div>
        </div>
        ` : ''}

        <div id="events-list">
            ${sortedEvents.map(event => {
                const [year, monthNum, day] = event.date.split('-').map(Number);
                const eventDate = new Date(year, monthNum - 1, day);
                const month = eventDate.toLocaleString('default', { month: 'short' });
                 return `
                    <div class="card event-card">
                        <div class="event-date">
                            <span class="month">${month}</span>
                            <span class="day">${day}</span>
                        </div>
                        <div class="event-details">
                            <h3>${event.title}</h3>
                            <p class="event-time"><span class="material-icons">schedule</span> ${event.time}</p>
                            <p class="event-description">${event.description}</p>
                        </div>
                    </div>
                `
            }).join('')}
             ${sortedEvents.length === 0 ? `<div class="card"><p>No upcoming events.</p></div>` : ''}
        </div>
    `;
};

const renderChatWindow = (chatId) => {
    const conversation = state.conversations.find(c => c.id === chatId);
    if (!conversation) return '<div class="chat-placeholder"><span class="material-icons">chat</span><p>Select a conversation to begin.</p></div>';

    const messages = state.messages[chatId] || [];
    const chatHtml = messages.map(msg => {
        const isUser = msg.senderId === state.currentUser.id;
        const sender = msg.senderId === 'support-agent' ? { name: 'Member Support' } : getUserById(msg.senderId);
        if (!sender) return ''; // Skip message if sender not found

        const senderClass = isUser ? 'user-message' : 'other-message';
        const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const showSenderInfo = conversation.type === 'group' && !isUser;

        const avatarHtml = showSenderInfo ? `<div class="avatar message-avatar">${getInitials(sender.name)}</div>` : '';
        const senderNameHtml = showSenderInfo ? `<div class="sender-name">${sender.name}</div>` : '';


        return `
            <div class="message-group ${senderClass}">
                ${avatarHtml}
                <div class="message-content-wrapper">
                    ${senderNameHtml}
                    <div class="message-bubble">
                        <div class="message-text">${msg.text}</div>
                        <div class="message-timestamp">${time}</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    const typingIndicator = state.isAiTyping && chatId === 'support' ? `
        <div class="message-group other-message">
             <div class="message-bubble typing-indicator">
                <span></span><span></span><span></span>
            </div>
        </div>
    ` : '';

    return `
        <div class="messages-area" id="messages-area">
            ${chatHtml}
            ${typingIndicator}
        </div>
        <form class="message-input-form" id="message-form">
            <input type="text" id="message-input" class="form-control" placeholder="Type your message..." autocomplete="off" required>
            <button type="submit" class="btn-send"><span class="material-icons">send</span></button>
        </form>
    `;
};

const renderNewMessageScreen = () => {
    return `
        <header class="chat-header">
             <div class="chat-header-info">
                 <h4>New Message</h4>
                 <p>Select members to start a conversation.</p>
            </div>
             <button class="btn-close-new-message" id="close-new-message-btn" aria-label="Close">
                <span class="material-icons">close</span>
             </button>
        </header>
        <div class="new-message-content">
            <form id="new-message-form">
                 <div class="form-group">
                    <label for="recipient-search">To:</label>
                    <div class="recipient-input-container">
                        <div id="recipient-pills" class="recipient-pills"></div>
                        <input type="text" id="recipient-search" placeholder="Search for members...">
                    </div>
                    <div id="recipient-results" class="recipient-results"></div>
                </div>

                <div class="form-group hidden" id="group-name-container">
                    <label for="group-name">Group Name (optional)</label>
                    <input type="text" id="group-name" class="form-control">
                </div>

                <div class="form-group">
                    <label for="new-message-text">Message:</label>
                    <textarea id="new-message-text" class="form-control" required></textarea>
                </div>
                <button type="submit" class="btn btn-primary">Send Message</button>
            </form>
        </div>
    `;
};

const renderMessages = () => {
    const userConversations = state.conversations.filter(c => c.participants.includes(state.currentUser.id));

    if (!state.activeChatId && userConversations.length > 0) {
        state.activeChatId = userConversations[0].id;
    }

    const getConversationDisplayDetails = (conv) => {
        const lastMessage = state.messages[conv.id]?.[state.messages[conv.id].length - 1] || { text: 'No messages yet...' };
        let name, avatar;

        if (conv.type === 'support') {
            name = conv.name;
            avatar = `<div class="avatar support-avatar"><span class="material-icons">${conv.avatarIcon}</span></div>`;
        } else if (conv.type === 'group') {
            name = conv.name;
            avatar = `<div class="avatar group-avatar"><span class="material-icons">groups</span></div>`;
        } else { // Direct message
            const otherParticipantId = conv.participants.find(pId => pId !== state.currentUser.id);
            const otherUser = getUserById(otherParticipantId);
            name = otherUser ? otherUser.name : 'Unknown User';
            avatar = `<div class="avatar direct-message-avatar"><span class="material-icons">person</span></div>`;
        }
        return { name, avatar, lastMessage };
    };

    let mainContent;
    if (state.messagesView === 'new') {
        mainContent = renderNewMessageScreen();
    } else {
        const activeConversation = state.conversations.find(c => c.id === state.activeChatId);
        let headerTitle = 'Select a chat', headerSubtitle = '', headerAvatar = '';
        
        if (activeConversation) {
             const { name, avatar } = getConversationDisplayDetails(activeConversation);
             headerAvatar = avatar;
             headerTitle = name;

            if (activeConversation.type === 'support') {
                headerSubtitle = 'Online';
            } else if (activeConversation.type === 'group') {
                 headerSubtitle = `${activeConversation.participants.length} Members`;
            } else { // Direct
                const otherParticipantId = activeConversation.participants.find(pId => pId !== state.currentUser.id);
                const otherUser = getUserById(otherParticipantId);
                if (otherUser) {
                    headerSubtitle = `${otherUser.location}, ${otherUser.region}`;
                } else {
                     headerSubtitle = 'Online';
                }
            }
        }

        mainContent = `
            <header class="chat-header">
                ${headerAvatar}
                <div class="chat-header-info">
                     <h4>${headerTitle}</h4>
                     <p>${headerSubtitle}</p>
                </div>
            </header>
            ${renderChatWindow(state.activeChatId)}
        `;
    }

    return `
        <div class="page-header no-margin">
            <h2>Messages</h2>
        </div>
        <div class="messages-container">
            <aside class="chat-sidebar">
                <div class="chat-sidebar-header">
                    <h3>Conversations</h3>
                    <button class="btn-new-message" id="new-message-btn" aria-label="New Message">
                        <span class="material-icons">edit</span>
                    </button>
                </div>
                <ul class="conversation-list">
                    ${userConversations.map(conv => {
                        const { name, avatar, lastMessage } = getConversationDisplayDetails(conv);
                        return `
                        <li class="conversation-item ${conv.id === state.activeChatId ? 'active' : ''}" data-conversation-id="${conv.id}">
                            ${avatar}
                            <div class="conversation-details">
                                <h4>${name}</h4>
                                <p>${lastMessage.text}</p>
                            </div>
                        </li>
                        `
                    }).join('')}
                </ul>
            </aside>
            <section class="chat-window">
                ${mainContent}
            </section>
        </div>
    `;
};


const renderAdminDashboard = () => {
    return `
        <div class="page-header">
            <h2>Admin Dashboard</h2>
            <p>Manage community content and members.</p>
        </div>
        <div class="dashboard-grid">
            <div class="card stat-card">
                <span class="material-icons">groups</span>
                <div class="stat-info">
                    <div class="value">${mockUsers.length}</div>
                    <div class="label">Total Members</div>
                </div>
            </div>
            <div class="card stat-card">
                <span class="material-icons">public</span>
                <div class="stat-info">
                    <div class="value">9</div>
                    <div class="label">Regions</div>
                </div>
            </div>
            <div class="card stat-card">
                <span class="material-icons">location_city</span>
                <div class="stat-info">
                    <div class="value">88</div>
                    <div class="label">Locations</div>
                </div>
            </div>
        </div>
        <div class="admin-section">
            <h3>Create New Announcement</h3>
            <div class="card">
                <form id="announcement-form">
                    <div class="form-group">
                        <label for="ann-title">Title</label>
                        <input type="text" id="ann-title" class="form-control" required>
                    </div>
                     <div class="form-row">
                        <div class="form-group">
                            <label for="ann-category">Category</label>
                            <select id="ann-category" class="form-control" required>
                                <option value="" disabled selected>Select a Category</option>
                                ${Object.keys(categories).map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="ann-sub-category">Sub-Category</label>
                            <select id="ann-sub-category" class="form-control" required disabled>
                                <option value="" disabled selected>Select Category First</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="ann-content">Content</label>
                        <textarea id="ann-content" class="form-control" required></textarea>
                        <button type="button" class="btn btn-ai" id="generate-ai-content">
                            <span class="material-icons">auto_awesome</span> Generate with AI
                        </button>
                    </div>
                    <div id="ai-spinner" class="loading-spinner hidden"></div>
                    <button type="submit" class="btn btn-primary">Post Announcement</button>
                </form>
            </div>
        </div>
    `;
};


// --- EVENT HANDLERS ---
const attachEventListeners = () => {
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  const navLinks = document.querySelectorAll('.nav-item a');
  navLinks.forEach(link => {
    link.addEventListener('click', handleNavigation);
  });
  
  attachPageSpecificEventListeners();
};

const attachPageSpecificEventListeners = () => {
    if (state.currentView === 'announcements') {
        const searchInput = document.getElementById('search-input');
        const categoryFilter = document.getElementById('category-filter');
        const subCategoryFilter = document.getElementById('sub-category-filter');
        if (searchInput) searchInput.addEventListener('input', renderAnnouncementsList);
        if (categoryFilter) categoryFilter.addEventListener('change', handleCategoryFilterChange);
        if (subCategoryFilter) subCategoryFilter.addEventListener('change', renderAnnouncementsList);
        handleCategoryFilterChange();
    } else if (state.currentView === 'admin') {
        const aiButton = document.getElementById('generate-ai-content');
        if (aiButton) aiButton.addEventListener('click', handleAiGenerate);
        const annForm = document.getElementById('announcement-form');
        if (annForm) annForm.addEventListener('submit', handlePostAnnouncement);
        const annCategorySelect = document.getElementById('ann-category');
        if(annCategorySelect) annCategorySelect.addEventListener('change', handleAdminCategoryChange);

    } else if (state.currentView === 'members') {
        const searchInput = document.getElementById('member-search-input');
        if (searchInput) searchInput.addEventListener('input', handleMemberSearch);
    } else if (state.currentView === 'calendar') {
        const newEventForm = document.getElementById('new-event-form');
        if (newEventForm) newEventForm.addEventListener('submit', handleAddNewEvent);
    } else if (state.currentView === 'messages') {
        document.getElementById('new-message-btn')?.addEventListener('click', handleStartNewMessage);
        
        document.querySelectorAll('.conversation-item').forEach(item => {
            item.addEventListener('click', handleSelectConversation);
        });

        if (state.messagesView === 'chat') {
            const messageForm = document.getElementById('message-form');
            if (messageForm) messageForm.addEventListener('submit', handleSendMessage);
            scrollToBottom(document.getElementById('messages-area'));
        } else if (state.messagesView === 'new') {
            document.getElementById('close-new-message-btn')?.addEventListener('click', handleCloseNewMessage);
            document.getElementById('new-message-form')?.addEventListener('submit', handleCreateConversation);
            document.getElementById('recipient-search')?.addEventListener('input', handleRecipientSearch);
            document.getElementById('recipient-pills')?.addEventListener('click', handleRemoveRecipient);
        }
    }
};

const handleStartNewMessage = () => {
    state.messagesView = 'new';
    state.newMessageRecipients = [];
    renderPageContent();
};

const handleCloseNewMessage = () => {
    state.messagesView = 'chat';
    state.newMessageRecipients = [];
    renderPageContent();
};

const handleSelectConversation = (e) => {
    const convId = (e.currentTarget as HTMLElement).dataset.conversationId;
    state.activeChatId = convId;
    state.messagesView = 'chat';
    renderPageContent();
};

const handleCreateConversation = (e) => {
    e.preventDefault();
    const recipientIds = state.newMessageRecipients.map(r => r.id);
    const messageText = (document.getElementById('new-message-text') as HTMLTextAreaElement).value.trim();
    const groupName = (document.getElementById('group-name') as HTMLInputElement).value.trim();

    if (recipientIds.length === 0) {
        alert('Please select at least one recipient.');
        return;
    }
    if (!messageText) {
        alert('Please enter a message.');
        return;
    }
    
    const allParticipants = [state.currentUser.id, ...recipientIds].sort((a, b) => Number(a) - Number(b));
    
    let existingConv;
    // Only check for existing conv for direct messages
    if (allParticipants.length === 2) {
        existingConv = state.conversations.find(c => {
            if (c.type !== 'direct' && c.participants.length !== 2) return false;
            const sortedParticipants = [...c.participants].sort((a, b) => Number(a) - Number(b));
            return JSON.stringify(sortedParticipants) === JSON.stringify(allParticipants);
        });
    }

    if (existingConv) {
        state.activeChatId = existingConv.id;
    } else {
        const newConvId = `conv-${Date.now()}`;
        const isGroup = allParticipants.length > 2;
        let finalGroupName = '';

        if (isGroup) {
            if (groupName) {
                finalGroupName = groupName;
            } else {
                const participantNames = state.newMessageRecipients.slice(0, 3).map(p => p.name.split(' ')[0]);
                finalGroupName = participantNames.join(', ');
            }
        }

        const newConv = {
            id: newConvId,
            participants: allParticipants,
            type: isGroup ? 'group' : 'direct',
            name: finalGroupName,
        };
       
        state.conversations.push(newConv);
        state.messages[newConvId] = []; // Initialize empty message array
        state.activeChatId = newConvId;
    }
    
    // Add the new message to the conversation
    state.messages[state.activeChatId].push({
        id: Date.now(),
        senderId: state.currentUser.id,
        text: messageText,
        timestamp: new Date().toISOString(),
    });

    state.messagesView = 'chat';
    state.newMessageRecipients = [];
    renderPageContent();
};


const handleRecipientSearch = (e) => {
    const searchTerm = (e.target as HTMLInputElement).value.toLowerCase();
    const resultsContainer = document.getElementById('recipient-results');
    if (!resultsContainer) return;

    if (searchTerm.length === 0) {
        resultsContainer.innerHTML = '';
        resultsContainer.classList.remove('active');
        return;
    }

    const availableMembers = mockUsers.filter(u => 
        u.id !== state.currentUser.id && 
        u.role === 'member' &&
        !state.newMessageRecipients.some(r => r.id === u.id)
    );

    const filteredMembers = availableMembers.filter(m => m.name.toLowerCase().includes(searchTerm));

    if (filteredMembers.length > 0) {
        resultsContainer.innerHTML = filteredMembers.map(member => `
            <div class="recipient-result-item" data-id="${member.id}" data-name="${member.name}">
                <div class="avatar">${getInitials(member.name)}</div>
                <span>${member.name}</span>
            </div>
        `).join('');
        resultsContainer.classList.add('active');
        
        document.querySelectorAll('.recipient-result-item').forEach(item => {
            item.addEventListener('click', handleSelectRecipient);
        });

    } else {
        resultsContainer.innerHTML = '<div class="no-results">No members found</div>';
        resultsContainer.classList.add('active');
    }
};

const handleSelectRecipient = (e) => {
    const target = e.currentTarget as HTMLElement;
    const userId = parseInt(target.dataset.id);
    const userName = target.dataset.name;

    state.newMessageRecipients.push({ id: userId, name: userName });
    
    const searchInput = document.getElementById('recipient-search') as HTMLInputElement;
    searchInput.value = '';
    searchInput.focus();
    
    const resultsContainer = document.getElementById('recipient-results');
    resultsContainer.innerHTML = '';
    resultsContainer.classList.remove('active');

    renderRecipientPills();
};

const handleRemoveRecipient = (e) => {
    const target = e.target as HTMLElement;
    if (target.classList.contains('remove-recipient')) {
        const userId = parseInt(target.dataset.id);
        state.newMessageRecipients = state.newMessageRecipients.filter(r => r.id !== userId);
        renderRecipientPills();
    }
};

const renderRecipientPills = () => {
    const pillsContainer = document.getElementById('recipient-pills');
    if (pillsContainer) {
        pillsContainer.innerHTML = state.newMessageRecipients.map(r => `
            <span class="recipient-pill" data-id="${r.id}">
                ${r.name}
                <button type="button" class="remove-recipient" data-id="${r.id}">&times;</button>
            </span>
        `).join('');
    }

    // Show/hide group name input
    const groupNameContainer = document.getElementById('group-name-container');
    if (groupNameContainer) {
        if (state.newMessageRecipients.length > 1) {
            groupNameContainer.classList.remove('hidden');
        } else {
            groupNameContainer.classList.add('hidden');
        }
    }
};


const handleCategoryFilterChange = () => {
    const categoryFilter = document.getElementById('category-filter') as HTMLSelectElement;
    const subCategoryFilter = document.getElementById('sub-category-filter') as HTMLSelectElement;
    if (!categoryFilter || !subCategoryFilter) return;

    const selectedCategory = categoryFilter.value;
    subCategoryFilter.innerHTML = '<option value="all">All Sub-Categories</option>'; // Reset

    if (selectedCategory !== 'all' && categories[selectedCategory]) {
        categories[selectedCategory].forEach(subCat => {
            const option = document.createElement('option');
            option.value = subCat;
            option.textContent = subCat;
            subCategoryFilter.appendChild(option);
        });
    }
    renderAnnouncementsList();
};

const handleAdminCategoryChange = () => {
    const categorySelect = document.getElementById('ann-category') as HTMLSelectElement;
    const subCategorySelect = document.getElementById('ann-sub-category') as HTMLSelectElement;
    if (!categorySelect || !subCategorySelect) return;

    const selectedCategory = categorySelect.value;
    subCategorySelect.innerHTML = '<option value="" disabled selected>Select Sub-Category</option>'; // Reset
    subCategorySelect.disabled = true;

    if (selectedCategory && categories[selectedCategory]) {
        categories[selectedCategory].forEach(subCat => {
            const option = document.createElement('option');
            option.value = subCat;
            option.textContent = subCat;
            subCategorySelect.appendChild(option);
        });
        subCategorySelect.disabled = false;
    }
};

const handlePostAnnouncement = (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const title = (document.getElementById('ann-title') as HTMLInputElement).value;
    const category = (document.getElementById('ann-category') as HTMLSelectElement).value;
    const subCategory = (document.getElementById('ann-sub-category') as HTMLSelectElement).value;
    const content = (document.getElementById('ann-content') as HTMLTextAreaElement).value;

    if (!title || !category || !subCategory || !content) {
        alert("Please fill out all fields.");
        return;
    }
    
    const newAnnouncement = {
        id: Date.now(),
        title,
        category,
        subCategory,
        content,
        author: state.currentUser.name,
        date: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
    };

    mockAnnouncements.push(newAnnouncement);
    alert('Announcement posted successfully!');
    form.reset();
    handleAdminCategoryChange(); // Reset sub-category dropdown
};

const handleLogin = (e) => {
  e.preventDefault();
  const email = (document.getElementById('email') as HTMLInputElement).value;
  const password = (document.getElementById('password') as HTMLInputElement).value;

  const user = mockUsers.find(u => u.email === email && u.password === password);

  if (user) {
    state.currentUser = user;
    state.currentView = 'announcements';
    render();
  } else {
    alert('Invalid credentials');
  }
};

const handleNavigation = (e) => {
    e.preventDefault();
    const link = e.currentTarget as HTMLAnchorElement;
    const view = link.getAttribute('href').substring(1);
    
    if (view !== state.currentView) {
        state.currentView = view;
        document.querySelector('.nav-item a.active')?.classList.remove('active');
        link.classList.add('active');
        renderPageContent();
    }
};

const handleMemberSearch = (e) => {
    const searchTerm = (e.target as HTMLInputElement).value.toLowerCase();
    const allMembers = mockUsers.filter(u => u.role === 'member');
    const filteredMembers = allMembers.filter(member => 
        member.name.toLowerCase().includes(searchTerm) ||
        member.location.toLowerCase().includes(searchTerm) ||
        member.region.toLowerCase().includes(searchTerm)
    );
    const membersListEl = document.getElementById('members-list');
    if (membersListEl) {
        membersListEl.innerHTML = renderMemberList(filteredMembers);
    }
};

const handleAddNewEvent = (e) => {
    e.preventDefault();
    const titleInput = document.getElementById('event-title') as HTMLInputElement;
    const dateInput = document.getElementById('event-date') as HTMLInputElement;
    const timeInput = document.getElementById('event-time') as HTMLInputElement;
    const descriptionInput = document.getElementById('event-description') as HTMLTextAreaElement;

    const newEvent = {
        id: mockEvents.length + Date.now(), // More robust ID
        title: titleInput.value,
        date: dateInput.value,
        time: timeInput.value,
        description: descriptionInput.value,
    };

    mockEvents.push(newEvent);
    renderPageContent(); // Re-render the calendar view
};

const handleSendMessage = (e) => {
    e.preventDefault();
    const input = document.getElementById('message-input') as HTMLInputElement;
    const messageText = input.value.trim();

    if (messageText === '' || !state.activeChatId) return;

    const newMessage = {
        id: Date.now(),
        senderId: state.currentUser.id,
        text: messageText,
        timestamp: new Date().toISOString(),
    };

    if (!state.messages[state.activeChatId]) {
        state.messages[state.activeChatId] = [];
    }

    state.messages[state.activeChatId].push(newMessage);
    input.value = '';
    
    renderPageContent();
    (document.getElementById('message-input') as HTMLInputElement)?.focus();

    if (state.activeChatId === 'support') {
        getSupportAiResponse(messageText);
    }
};

const getSupportAiResponse = async (userMessage) => {
     if (!ai) {
        alert("AI support is currently unavailable.");
        return;
    }
    state.isAiTyping = true;
    renderPageContent(); // Re-render to show typing indicator

    try {
        const prompt = `A user in the GoldStab Community asked: "${userMessage}". Provide a helpful and concise response.`;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                 systemInstruction: "You are a friendly and helpful Member Support agent for the GoldStab Community, a private portal for members of an organization. Keep your answers brief and to the point.",
            }
        });

        const aiMessage = {
            id: Date.now(),
            senderId: 'support-agent',
            text: response.text,
            timestamp: new Date().toISOString(),
        };
        state.messages[state.activeChatId].push(aiMessage);

    } catch (error) {
        console.error("AI support response failed:", error);
        const errorMessage = {
            id: Date.now(),
            senderId: 'support-agent',
            text: "I'm sorry, I'm having trouble connecting right now. Please try again later.",
            timestamp: new Date().toISOString(),
        };
        state.messages[state.activeChatId].push(errorMessage);
    } finally {
        state.isAiTyping = false;
        renderPageContent(); // Re-render to show AI message and remove typing indicator
    }
};

const handleAiGenerate = async () => {
    if (!ai) {
        alert("AI service is not available.");
        return;
    }
    const title = (document.getElementById('ann-title') as HTMLInputElement).value;
    if (!title) {
        alert("Please provide a title for the announcement first.");
        return;
    }

    const spinner = document.getElementById('ai-spinner');
    const contentTextArea = document.getElementById('ann-content') as HTMLTextAreaElement;
    const aiButton = document.getElementById('generate-ai-content') as HTMLButtonElement;

    spinner.classList.remove('hidden');
    aiButton.disabled = true;
    contentTextArea.disabled = true;

    try {
        const prompt = `Based on the title "${title}", write a professional and clear announcement for the members of the GoldStab Community.`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                systemInstruction: 'You are a community manager writing a clear and engaging announcement for members. Be concise and professional.',
            },
        });
        
        contentTextArea.value = response.text;

    } catch (error) {
        console.error("AI content generation failed:", error);
        alert("Failed to generate content. Please try again.");
    } finally {
        spinner.classList.add('hidden');
        aiButton.disabled = false;
        contentTextArea.disabled = false;
    }
};


// --- INITIALIZATION ---
const init = () => {
  const hash = window.location.hash.substring(1);
  if (state.currentUser && (hash === 'announcements' || hash === 'members' || hash === 'calendar' || hash === 'messages' || hash === 'admin')) {
      state.currentView = hash;
  } else if (state.currentUser) {
      state.currentView = 'announcements';
  } else {
      state.currentView = 'login';
  }
  render();
};

init();