let currentNotes = null;

async function processChat() {
    const url = document.getElementById('chatUrl').value;
    const allowDataCollection = document.getElementById('allowDataCollection').checked;
    
    if (!url) {
        alert('Please enter a chat URL');
        return;
    }
    
    // Show loading
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('preview').classList.add('hidden');
    
    try {
        const response = await axios.post('/api/process-chat', {
            url: url,
            allowDataCollection: allowDataCollection
        });
        
        if (response.data.success) {
            currentNotes = response.data.data;
            displayNotes(currentNotes);
            document.getElementById('preview').classList.remove('hidden');
        } else {
            alert('Error: ' + response.data.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to process chat. Please try again.');
    } finally {
        document.getElementById('loading').classList.add('hidden');
    }
}

function displayNotes(notes) {
    const content = document.getElementById('notesContent');
    
    let html = `
        <div class="mb-6 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-l-4 border-blue-500">
            <h1 class="text-3xl font-bold text-gray-800 mb-2">${notes.title}</h1>
            <p class="text-gray-600 italic">${notes.summary}</p>
            <div class="mt-4 text-sm text-gray-500">
                <i class="fas fa-info-circle mr-1"></i>
                ${notes.metadata.messageCount} messages • Processed on ${new Date(notes.metadata.processedAt).toLocaleDateString()}
            </div>
        </div>
    `;
    
    notes.sections.forEach((section, index) => {
        const iconMap = {
            'definition': 'fas fa-book-open text-blue-600',
            'explanation': 'fas fa-lightbulb text-yellow-600',
            'example': 'fas fa-star text-green-600',
            'list': 'fas fa-list text-purple-600',
            'code': 'fas fa-code text-red-600'
        };
        
        const colorMap = {
            'definition': 'border-blue-200 bg-blue-50',
            'explanation': 'border-yellow-200 bg-yellow-50',
            'example': 'border-green-200 bg-green-50',
            'list': 'border-purple-200 bg-purple-50',
            'code': 'border-red-200 bg-red-50'
        };
        
        html += `
            <div class="note-section mb-6 p-6 rounded-lg border-2 ${colorMap[section.type] || 'border-gray-200 bg-gray-50'}">
                <h2 class="text-xl font-semibold text-gray-800 mb-3 flex items-center">
                    <i class="${iconMap[section.type] || 'fas fa-bookmark text-gray-600'} mr-2"></i>
                    ${section.heading}
                </h2>
                <div class="prose max-w-none">
                    ${formatContent(section.content, section.type)}
                </div>
            </div>
        `;
    });
    
    content.innerHTML = html;
}

function formatContent(content, type) {
    if (type === 'code') {
        const cleanContent = content.replace(/```[\w]*\n?/g, '').replace(/```$/g, '');
        return `<pre class="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto"><code>${cleanContent}</code></pre>`;
    }
    
    // Convert markdown-like formatting
    content = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    content = content.replace(/\n/g, '<br>');
    
    return `<div class="text-gray-700">${content}</div>`;
}

function downloadPDF() {
    if (!currentNotes) return;
    
    const element = document.getElementById('notesContent');
    const opt = {
        margin: 1,
        filename: `${currentNotes.title.substring(0, 30)}_notes.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    };
    
    html2pdf().set(opt).from(element).save();
}

function downloadDOCX() {
    if (!currentNotes) return;
    
    // Simple DOCX download (in a real implementation, you'd use a proper library)
    let docContent = `${currentNotes.title}\n\n`;
    docContent += `${currentNotes.summary}\n\n`;
    
    currentNotes.sections.forEach(section => {
        docContent += `${section.heading}\n`;
        docContent += `${section.content}\n\n`;
    });
    
    const blob = new Blob([docContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentNotes.title.substring(0, 30)}_notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
}

// Demo functionality - remove URL requirement for testing
document.addEventListener('DOMContentLoaded', function() {
    // Add demo button
    const demoButton = document.createElement('button');
    demoButton.innerHTML = '<i class="fas fa-play mr-2"></i>Try Demo';
    demoButton.className = 'ml-2 bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200';
    demoButton.onclick = function() {
        document.getElementById('chatUrl').value = 'demo://sample-chat';
        processChat();
    };
    
    const processButton = document.querySelector('button[onclick="processChat()"]');
    if (processButton && processButton.parentNode) {
        processButton.parentNode.appendChild(demoButton);
    }
});