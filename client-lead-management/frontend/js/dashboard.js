// ========== GLOBAL VARIABLES ==========
let allLeads = []; // Store all leads
let filteredLeads = [];
let currentLeadId = null;

// Check authentication
const token = localStorage.getItem('token');
console.log('Token from storage:', token ? 'Present' : 'Missing');

if (!token) {
    console.log('No token found, redirecting to login...');
    window.location.href = 'login.html';
}

// ========== PAGE LOAD ==========
document.addEventListener('DOMContentLoaded', function() {
    console.log('Dashboard loaded, fetching leads...');
    loadLeads();
    
    // Set user email
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    document.getElementById('userEmail').textContent = user.email || 'Admin';
    
    // Search/filter event listeners
    document.getElementById('searchInput')?.addEventListener('input', filterLeads);
    document.getElementById('statusFilter')?.addEventListener('change', filterLeads);
    document.getElementById('sourceFilter')?.addEventListener('change', filterLeads);
});

// ========== LOAD LEADS ==========
async function loadLeads() {
    console.log('Loading leads...');
    
    const currentToken = localStorage.getItem('token');
    
    if (!currentToken) {
        showError('Session expired. Please login again.');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }
    
    try {
        const response = await fetch('http://localhost:5000/api/leads', {
            method: 'GET',
            headers: {
                'x-auth-token': currentToken,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Response status:', response.status);
        
        if (response.status === 401) {
            localStorage.removeItem('token');
            showError('Session expired. Please login again.');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            return;
        }
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Leads data received:', data);
        
        if (data.success) {
            allLeads = data.data;
            filteredLeads = [...allLeads];
            displayLeads(filteredLeads);
            updateStats(filteredLeads);
        } else {
            showError('Failed to load leads: ' + data.message);
        }
    } catch (error) {
        console.error('Error loading leads:', error);
        showError('Connection error. Is backend running?');
    }
}

// ========== DISPLAY LEADS ==========
function displayLeads(leadsToShow) {
    const tbody = document.getElementById('leadsList');
    const loadingDiv = document.getElementById('loading');
    const leadsTable = document.getElementById('leadsTable');
    const noDataDiv = document.getElementById('noData');
    
    if (loadingDiv) loadingDiv.style.display = 'none';
    
    if (!tbody) {
        console.error('leadsList element not found!');
        return;
    }
    
    if (!leadsToShow || leadsToShow.length === 0) {
        if (leadsTable) leadsTable.style.display = 'none';
        if (noDataDiv) {
            noDataDiv.style.display = 'block';
            noDataDiv.innerHTML = `
                <i class="fas fa-inbox no-data-icon"></i>
                <p>No leads found matching your criteria.</p>
                <button onclick="resetFilters()" class="btn">
                    <i class="fas fa-redo"></i> Reset Filters
                </button>
            `;
        }
        return;
    }
    
    if (leadsTable) leadsTable.style.display = 'block';
    if (noDataDiv) noDataDiv.style.display = 'none';
    
    let html = '';
    leadsToShow.forEach(lead => {
        html += `
            <tr>
                <td><i class="fas fa-user" style="margin-right: 8px; color: #667eea;"></i>${lead.name || '-'}</td>
                <td><i class="fas fa-envelope" style="margin-right: 8px; color: #718096;"></i>${lead.email || '-'}</td>
                <td><i class="fas fa-phone" style="margin-right: 8px; color: #718096;"></i>${lead.phone || '-'}</td>
                <td><i class="fas fa-globe" style="margin-right: 8px; color: #718096;"></i>${lead.source || 'Website'}</td>
                <td>
                    <select onchange="updateStatus('${lead._id}', this.value)" class="status-badge status-${lead.status || 'new'}">
                        <option value="new" ${lead.status === 'new' ? 'selected' : ''}><i class="fas fa-star"></i> New</option>
                        <option value="contacted" ${lead.status === 'contacted' ? 'selected' : ''}><i class="fas fa-phone"></i> Contacted</option>
                        <option value="converted" ${lead.status === 'converted' ? 'selected' : ''}><i class="fas fa-check-circle"></i> Converted</option>
                    </select>
                </td>
                <td>
                    <button onclick="viewNotes('${lead._id}')" class="btn-small">
                        <i class="fas fa-sticky-note"></i> ${lead.notes?.length || 0}
                    </button>
                </td>
                <td>
                    <div class="action-buttons">
                        <button onclick="deleteLead('${lead._id}')" class="btn-small btn-danger">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
}

// ========== FILTER LEADS ==========
function filterLeads() {
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('statusFilter')?.value || 'all';
    const sourceFilter = document.getElementById('sourceFilter')?.value || 'all';
    
    filteredLeads = allLeads.filter(lead => {
        // Search filter
        const matchesSearch = searchTerm === '' || 
            lead.name?.toLowerCase().includes(searchTerm) ||
            lead.email?.toLowerCase().includes(searchTerm) ||
            (lead.phone && lead.phone.includes(searchTerm));
        
        // Status filter
        const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
        
        // Source filter
        const matchesSource = sourceFilter === 'all' || lead.source === sourceFilter;
        
        return matchesSearch && matchesStatus && matchesSource;
    });
    
    displayLeads(filteredLeads);
    updateStats(filteredLeads);
    showActiveFilters(searchTerm, statusFilter, sourceFilter);
}

// ========== SHOW ACTIVE FILTERS ==========
function showActiveFilters(search, status, source) {
    const container = document.getElementById('activeFilters');
    if (!container) return;
    
    let html = '';
    
    if (search) {
        html += `<span class="filter-tag"><i class="fas fa-search"></i> "${search}" <button onclick="clearSearch()"><i class="fas fa-times"></i></button></span>`;
    }
    if (status !== 'all') {
        const statusIcon = {
            'new': '⭐',
            'contacted': '📞',
            'converted': '✅'
        }[status] || '📊';
        html += `<span class="filter-tag">${statusIcon} ${status} <button onclick="clearStatus()"><i class="fas fa-times"></i></button></span>`;
    }
    if (source !== 'all') {
        const sourceIcon = {
            'Website': '🌐',
            'Facebook': '📘',
            'Google': '🔍',
            'Reference': '👥',
            'Other': '📌'
        }[source] || '🌐';
        html += `<span class="filter-tag">${sourceIcon} ${source} <button onclick="clearSource()"><i class="fas fa-times"></i></button></span>`;
    }
    
    container.innerHTML = html;
}

// ========== CLEAR FILTERS ==========
function clearSearch() {
    document.getElementById('searchInput').value = '';
    filterLeads();
}

function clearStatus() {
    document.getElementById('statusFilter').value = 'all';
    filterLeads();
}

function clearSource() {
    document.getElementById('sourceFilter').value = 'all';
    filterLeads();
}

function resetFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('statusFilter').value = 'all';
    document.getElementById('sourceFilter').value = 'all';
    filterLeads();
}

// ========== UPDATE STATISTICS ==========
function updateStats(leadsToShow) {
    const total = leadsToShow?.length || 0;
    const newLeads = leadsToShow?.filter(l => l?.status === 'new').length || 0;
    const contacted = leadsToShow?.filter(l => l?.status === 'contacted').length || 0;
    const converted = leadsToShow?.filter(l => l?.status === 'converted').length || 0;
    
    document.getElementById('totalLeads').textContent = total;
    document.getElementById('newLeads').textContent = newLeads;
    document.getElementById('contactedLeads').textContent = contacted;
    document.getElementById('convertedLeads').textContent = converted;
}

// ========== EXPORT TO CSV ==========
function exportToCSV() {
    if (!filteredLeads || filteredLeads.length === 0) {
        alert('No leads to export!');
        return;
    }
    
    // Define CSV headers
    const headers = ['Name', 'Email', 'Phone', 'Source', 'Status', 'Notes Count', 'Created Date'];
    
    // Convert leads to CSV rows
    const rows = filteredLeads.map(lead => [
        lead.name || '',
        lead.email || '',
        lead.phone || '',
        lead.source || 'Website',
        lead.status || 'new',
        lead.notes?.length || 0,
        lead.createdAt ? new Date(lead.createdAt).toLocaleDateString() : ''
    ]);
    
    // Combine headers and rows
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `leads_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Show success message
    alert(`✅ Exported ${filteredLeads.length} leads successfully!`);
}

// ========== SHOW ERROR ==========
function showError(message) {
    const tbody = document.getElementById('leadsList');
    const loadingDiv = document.getElementById('loading');
    const leadsTable = document.getElementById('leadsTable');
    
    if (loadingDiv) loadingDiv.style.display = 'none';
    if (leadsTable) leadsTable.style.display = 'none';
    
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 50px;">
                    <i class="fas fa-exclamation-circle" style="font-size: 48px; color: #f56565; margin-bottom: 15px;"></i>
                    <p style="color: #f56565;">❌ ${message}</p>
                    <button onclick="loadLeads()" class="btn">
                        <i class="fas fa-redo"></i> Retry
                    </button>
                </td>
            </tr>
        `;
    }
}

// ========== ADD LEAD MODAL ==========
function showAddLeadModal() {
    document.getElementById('addLeadModal').style.display = 'block';
}

function closeAddLeadModal() {
    document.getElementById('addLeadModal').style.display = 'none';
    document.getElementById('addLeadForm').reset();
}

// Add new lead
document.getElementById('addLeadForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const leadData = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value || '',
        source: document.getElementById('source').value || 'Website'
    };
    
    try {
        const response = await fetch('http://localhost:5000/api/leads', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(leadData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('✅ Lead added successfully!');
            closeAddLeadModal();
            loadLeads();
        } else {
            alert('❌ ' + (data.message || 'Failed to add lead'));
        }
    } catch (error) {
        console.error('Error adding lead:', error);
        alert('❌ Connection error');
    }
});

// ========== UPDATE STATUS ==========
async function updateStatus(leadId, status) {
    const currentToken = localStorage.getItem('token');
    
    try {
        const response = await fetch(`http://localhost:5000/api/leads/${leadId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'x-auth-token': currentToken
            },
            body: JSON.stringify({ status })
        });
        
        if (response.status === 401) {
            alert('Session expired. Please login again.');
            localStorage.removeItem('token');
            window.location.href = 'login.html';
            return;
        }
        
        const data = await response.json();
        
        if (data.success) {
            loadLeads();
        }
    } catch (error) {
        console.error('Error updating status:', error);
        alert('Failed to update status');
    }
}

// ========== DELETE LEAD ==========
async function deleteLead(leadId) {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    
    const currentToken = localStorage.getItem('token');
    
    try {
        const response = await fetch(`http://localhost:5000/api/leads/${leadId}`, {
            method: 'DELETE',
            headers: { 'x-auth-token': currentToken }
        });
        
        if (response.status === 401) {
            alert('Session expired. Please login again.');
            localStorage.removeItem('token');
            window.location.href = 'login.html';
            return;
        }
        
        const data = await response.json();
        
        if (data.success) {
            alert('✅ Lead deleted successfully!');
            loadLeads();
        } else {
            alert('❌ Failed to delete lead');
        }
    } catch (error) {
        console.error('Error deleting lead:', error);
        alert('❌ Connection error');
    }
}

// ========== NOTES FUNCTIONALITY ==========
async function viewNotes(leadId) {
    currentLeadId = leadId;
    
    try {
        const response = await fetch(`http://localhost:5000/api/leads/${leadId}`, {
            headers: {
                'x-auth-token': localStorage.getItem('token')
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const lead = data.data;
            document.getElementById('leadName').innerHTML = `<i class="fas fa-sticky-note"></i> Notes for ${lead.name}`;
            displayNotes(lead.notes || []);
        }
    } catch (error) {
        console.error('Error loading notes:', error);
    }
    
    document.getElementById('notesModal').style.display = 'block';
}

function closeNotesModal() {
    document.getElementById('notesModal').style.display = 'none';
    document.getElementById('noteText').value = '';
}

function displayNotes(notes) {
    const notesList = document.getElementById('notesList');
    
    if (notes.length === 0) {
        notesList.innerHTML = '<p style="text-align: center; color: #718096;"><i class="fas fa-sticky-note"></i> No notes yet</p>';
        return;
    }
    
    notesList.innerHTML = notes.map(note => `
        <div class="note-item">
            <div class="note-text"><i class="fas fa-comment"></i> ${note.text}</div>
            <div class="note-meta">
                <i class="fas fa-calendar"></i> ${new Date(note.createdAt).toLocaleString()}
            </div>
        </div>
    `).join('');
}

async function addNote() {
    const noteText = document.getElementById('noteText').value.trim();
    
    if (!noteText) {
        alert('Please enter a note');
        return;
    }
    
    try {
        const response = await fetch(`http://localhost:5000/api/leads/${currentLeadId}/notes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-auth-token': localStorage.getItem('token')
            },
            body: JSON.stringify({ text: noteText })
        });
        
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('noteText').value = '';
            viewNotes(currentLeadId);
            loadLeads();
        } else {
            alert('Failed to add note');
        }
    } catch (error) {
        console.error('Error adding note:', error);
        alert('Connection error');
    }
}

// ========== LOGOUT ==========
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

// ========== CLOSE MODALS ON OUTSIDE CLICK ==========
window.onclick = function(event) {
    const addModal = document.getElementById('addLeadModal');
    const notesModal = document.getElementById('notesModal');
    
    if (event.target === addModal) {
        closeAddLeadModal();
    }
    if (event.target === notesModal) {
        closeNotesModal();
    }
}