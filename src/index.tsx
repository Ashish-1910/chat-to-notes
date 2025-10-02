import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

// Enable CORS for API routes
app.use('/api/*', cors())

// Serve static files from public directory
app.use('/static/*', serveStatic({ root: './public' }))

// Types for chat processing
interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp?: string
}

interface FormattedContent {
  title: string
  summary: string
  sections: {
    heading: string
    content: string
    type: 'definition' | 'explanation' | 'example' | 'list' | 'code'
  }[]
  metadata: {
    source: string
    processedAt: string
    messageCount: number
  }
}

// API endpoint to process chat URLs
app.post('/api/process-chat', async (c) => {
  try {
    const { url, allowDataCollection } = await c.req.json()
    
    if (!url) {
      return c.json({ error: 'URL is required' }, 400)
    }

    // Extract chat content based on URL type
    const chatContent = await extractChatContent(url)
    
    if (!chatContent) {
      return c.json({ error: 'Failed to extract chat content or unsupported URL format' }, 400)
    }

    // Format the content for notes
    const formattedContent = formatChatForNotes(chatContent)

    // Store data for training if user consented
    if (allowDataCollection) {
      // In a real implementation, store in D1 database
      console.log('Storing chat data for model training with user consent')
    }

    return c.json({
      success: true,
      data: formattedContent
    })

  } catch (error) {
    console.error('Error processing chat:', error)
    return c.json({ error: 'Internal server error' }, 500)
  }
})

// Function to extract chat content from various AI platform URLs
async function extractChatContent(url: string): Promise<ChatMessage[] | null> {
  try {
    // For demo purposes, we'll simulate extraction
    // In a real implementation, you'd need to handle different platforms:
    
    if (url.includes('chat.openai.com')) {
      // ChatGPT URL handling
      return await extractChatGPTContent(url)
    } else if (url.includes('gemini.google.com')) {
      // Gemini URL handling
      return await extractGeminiContent(url)
    } else if (url.includes('claude.ai')) {
      // Claude URL handling
      return await extractClaudeContent(url)
    } else if (url.includes('grok.x.ai')) {
      // Grok URL handling
      return await extractGrokContent(url)
    } else {
      // For demo, return sample chat
      return getSampleChatContent()
    }
  } catch (error) {
    console.error('Error extracting chat content:', error)
    return null
  }
}

// Sample chat content for demonstration
function getSampleChatContent(): ChatMessage[] {
  return [
    {
      role: 'user',
      content: 'Explain the concept of machine learning and its main types.',
      timestamp: new Date().toISOString()
    },
    {
      role: 'assistant',
      content: `Machine Learning is a subset of artificial intelligence (AI) that enables computers to learn and make decisions without explicit programming.

**Definition**: Machine Learning (ML) is the process of training algorithms to find patterns in data and make predictions or decisions based on those patterns.

**Main Types of Machine Learning:**

1. **Supervised Learning**
   - Uses labeled training data
   - Examples: Classification, Regression
   - Algorithms: Linear Regression, Decision Trees, Neural Networks

2. **Unsupervised Learning**
   - Works with unlabeled data
   - Examples: Clustering, Dimensionality Reduction
   - Algorithms: K-Means, PCA, Autoencoders

3. **Reinforcement Learning**
   - Learns through interaction with environment
   - Uses rewards and penalties
   - Examples: Game playing, Robotics

**Key Applications:**
- Image recognition
- Natural language processing
- Recommendation systems
- Autonomous vehicles
- Medical diagnosis

**Benefits:**
- Automation of complex tasks
- Pattern discovery in large datasets
- Improved decision making
- Personalization of services`,
      timestamp: new Date().toISOString()
    },
    {
      role: 'user',
      content: 'Can you give me an example of how neural networks work?',
      timestamp: new Date().toISOString()
    },
    {
      role: 'assistant',
      content: `**Neural Networks: A Simple Example**

Think of a neural network like the human brain - it's made up of interconnected nodes (neurons) that process information.

**Basic Structure:**
1. **Input Layer**: Receives data
2. **Hidden Layers**: Process the data
3. **Output Layer**: Produces results

**Example: Image Recognition**
Let's say we want to identify if an image contains a cat:

1. **Input**: Pixel values of an image (e.g., 28x28 = 784 numbers)
2. **Processing**: 
   - First layer: Detects edges and basic shapes
   - Second layer: Combines edges to recognize features (ears, eyes)
   - Third layer: Combines features to identify objects
3. **Output**: Probability that the image contains a cat (0.95 = 95% confident)

**Training Process:**
1. Show the network thousands of cat images (labeled as "cat")
2. Network makes predictions
3. Compare predictions to correct answers
4. Adjust connection weights to improve accuracy
5. Repeat until the network becomes accurate

**Real-world Code Example:**
\`\`\`python
import tensorflow as tf

# Simple neural network
model = tf.keras.Sequential([
    tf.keras.layers.Dense(128, activation='relu'),
    tf.keras.layers.Dense(64, activation='relu'),
    tf.keras.layers.Dense(1, activation='sigmoid')
])

# Train the model
model.compile(optimizer='adam', loss='binary_crossentropy')
model.fit(training_data, labels, epochs=100)
\`\`\`

This is a simplified explanation, but it shows how neural networks learn patterns through examples and adjustment.`,
      timestamp: new Date().toISOString()
    }
  ]
}

// Platform-specific extraction functions (simplified for demo)
async function extractChatGPTContent(url: string): Promise<ChatMessage[]> {
  // In real implementation, you'd use web scraping or API access
  // For now, return sample content
  return getSampleChatContent()
}

async function extractGeminiContent(url: string): Promise<ChatMessage[]> {
  return getSampleChatContent()
}

async function extractClaudeContent(url: string): Promise<ChatMessage[]> {
  return getSampleChatContent()
}

async function extractGrokContent(url: string): Promise<ChatMessage[]> {
  return getSampleChatContent()
}

// Function to format chat content into structured notes
function formatChatForNotes(messages: ChatMessage[]): FormattedContent {
  // Extract title from first user message
  const firstUserMessage = messages.find(m => m.role === 'user')
  const title = firstUserMessage?.content.slice(0, 60) + '...' || 'Chat Notes'

  // Create summary from assistant responses
  const assistantMessages = messages.filter(m => m.role === 'assistant')
  const summary = assistantMessages.length > 0 
    ? assistantMessages[0].content.slice(0, 200) + '...'
    : 'No summary available'

  // Process messages into structured sections
  const sections: FormattedContent['sections'] = []
  
  for (let i = 0; i < messages.length; i++) {
    const message = messages[i]
    
    if (message.role === 'user') {
      sections.push({
        heading: `Question ${Math.floor(i/2) + 1}`,
        content: message.content,
        type: 'definition'
      })
    } else if (message.role === 'assistant') {
      // Parse assistant response for different types of content
      const content = message.content
      
      // Check for definitions
      if (content.includes('**Definition') || content.toLowerCase().includes('definition:')) {
        sections.push({
          heading: 'Definition',
          content: extractDefinition(content),
          type: 'definition'
        })
      }
      
      // Check for examples
      if (content.includes('**Example') || content.toLowerCase().includes('example:')) {
        sections.push({
          heading: 'Example',
          content: extractExample(content),
          type: 'example'
        })
      }
      
      // Check for code blocks
      if (content.includes('```')) {
        sections.push({
          heading: 'Code Example',
          content: extractCodeBlock(content),
          type: 'code'
        })
      }
      
      // Check for lists
      if (content.includes('1.') || content.includes('•') || content.includes('-')) {
        sections.push({
          heading: 'Key Points',
          content: extractList(content),
          type: 'list'
        })
      }
      
      // General explanation if no specific patterns found
      if (sections.length === 0 || !sections.some(s => s.content === content)) {
        sections.push({
          heading: 'Explanation',
          content: content,
          type: 'explanation'
        })
      }
    }
  }

  return {
    title,
    summary,
    sections,
    metadata: {
      source: 'AI Chat Conversation',
      processedAt: new Date().toISOString(),
      messageCount: messages.length
    }
  }
}

// Helper functions to extract specific content types
function extractDefinition(content: string): string {
  const lines = content.split('\n')
  for (const line of lines) {
    if (line.toLowerCase().includes('definition') || line.includes('**Definition')) {
      return line.replace(/\*\*/g, '').trim()
    }
  }
  return content.split('\n')[0]
}

function extractExample(content: string): string {
  const exampleIndex = content.toLowerCase().indexOf('example')
  if (exampleIndex !== -1) {
    return content.slice(exampleIndex).split('\n').slice(0, 5).join('\n')
  }
  return content
}

function extractCodeBlock(content: string): string {
  const codeMatch = content.match(/```[\s\S]*?```/)
  return codeMatch ? codeMatch[0] : content
}

function extractList(content: string): string {
  const lines = content.split('\n')
  const listLines = lines.filter(line => 
    line.trim().match(/^[\d]+\./) || 
    line.trim().startsWith('•') || 
    line.trim().startsWith('-')
  )
  return listLines.join('\n')
}

// API endpoint to get supported platforms
app.get('/api/platforms', (c) => {
  return c.json({
    supported: [
      { name: 'ChatGPT', domain: 'chat.openai.com', status: 'supported' },
      { name: 'Gemini', domain: 'gemini.google.com', status: 'supported' },
      { name: 'Claude', domain: 'claude.ai', status: 'supported' },
      { name: 'Grok', domain: 'grok.x.ai', status: 'supported' }
    ]
  })
})

// Main page
app.get('/', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Chat to Notes Converter</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <script src="https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js"></script>
        <style>
            .gradient-bg { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
            .note-section { transition: all 0.3s ease; }
            .note-section:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(0,0,0,0.1); }
            .pulse { animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
            @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        </style>
    </head>
    <body class="bg-gray-50 min-h-screen">
        <!-- Header -->
        <header class="gradient-bg text-white shadow-lg">
            <div class="max-w-6xl mx-auto px-4 py-6">
                <h1 class="text-3xl font-bold flex items-center">
                    <i class="fas fa-comments mr-3"></i>
                    Chat to Notes Converter
                </h1>
                <p class="text-blue-100 mt-2">Transform AI conversations into formatted study notes</p>
            </div>
        </header>

        <!-- Main Content -->
        <main class="max-w-6xl mx-auto px-4 py-8">
            <!-- URL Input Section -->
            <div class="bg-white rounded-lg shadow-md p-6 mb-8">
                <h2 class="text-2xl font-semibold text-gray-800 mb-4">
                    <i class="fas fa-link mr-2 text-blue-600"></i>
                    Convert Your Chat
                </h2>
                
                <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">
                            Paste your chat URL from ChatGPT, Gemini, Claude, or Grok:
                        </label>
                        <input 
                            type="url" 
                            id="chatUrl" 
                            placeholder="https://chat.openai.com/share/..." 
                            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                    </div>
                    
                    <div class="flex items-center space-x-2">
                        <input type="checkbox" id="allowDataCollection" class="rounded border-gray-300 text-blue-600 focus:ring-blue-500">
                        <label for="allowDataCollection" class="text-sm text-gray-600">
                            Allow us to use this chat for AI model improvement (optional)
                        </label>
                    </div>
                    
                    <button 
                        onclick="processChat()" 
                        class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200 flex items-center"
                    >
                        <i class="fas fa-magic mr-2"></i>
                        Convert to Notes
                    </button>
                </div>
            </div>

            <!-- Loading -->
            <div id="loading" class="hidden bg-white rounded-lg shadow-md p-8 mb-8 text-center">
                <div class="pulse">
                    <i class="fas fa-spinner fa-spin text-4xl text-blue-600 mb-4"></i>
                    <p class="text-gray-600">Processing your chat conversation...</p>
                </div>
            </div>

            <!-- Preview Section -->
            <div id="preview" class="hidden bg-white rounded-lg shadow-md p-6 mb-8">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-2xl font-semibold text-gray-800">
                        <i class="fas fa-eye mr-2 text-green-600"></i>
                        Notes Preview
                    </h2>
                    <div class="space-x-2">
                        <button onclick="downloadPDF()" class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg">
                            <i class="fas fa-file-pdf mr-1"></i> PDF
                        </button>
                        <button onclick="downloadDOCX()" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg">
                            <i class="fas fa-file-word mr-1"></i> DOCX
                        </button>
                    </div>
                </div>
                
                <div id="notesContent" class="prose max-w-none">
                    <!-- Generated notes will appear here -->
                </div>
            </div>

            <!-- Supported Platforms -->
            <div class="bg-white rounded-lg shadow-md p-6">
                <h2 class="text-2xl font-semibold text-gray-800 mb-4">
                    <i class="fas fa-robot mr-2 text-purple-600"></i>
                    Supported AI Platforms
                </h2>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div class="flex items-center p-4 bg-gray-50 rounded-lg">
                        <i class="fab fa-openai text-2xl text-green-600 mr-3"></i>
                        <div>
                            <div class="font-medium">ChatGPT</div>
                            <div class="text-sm text-gray-600">OpenAI</div>
                        </div>
                    </div>
                    <div class="flex items-center p-4 bg-gray-50 rounded-lg">
                        <i class="fab fa-google text-2xl text-blue-600 mr-3"></i>
                        <div>
                            <div class="font-medium">Gemini</div>
                            <div class="text-sm text-gray-600">Google</div>
                        </div>
                    </div>
                    <div class="flex items-center p-4 bg-gray-50 rounded-lg">
                        <i class="fas fa-brain text-2xl text-purple-600 mr-3"></i>
                        <div>
                            <div class="font-medium">Claude</div>
                            <div class="text-sm text-gray-600">Anthropic</div>
                        </div>
                    </div>
                    <div class="flex items-center p-4 bg-gray-50 rounded-lg">
                        <i class="fab fa-x-twitter text-2xl text-gray-800 mr-3"></i>
                        <div>
                            <div class="font-medium">Grok</div>
                            <div class="text-sm text-gray-600">X (Twitter)</div>
                        </div>
                    </div>
                </div>
            </div>
        </main>

        <!-- Footer -->
        <footer class="bg-gray-800 text-white text-center py-6 mt-12">
            <p>&copy; 2024 Chat to Notes Converter. Transform AI conversations into structured study materials.</p>
        </footer>

        <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
        <script>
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
                
                let html = \`
                    <div class="mb-6 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-l-4 border-blue-500">
                        <h1 class="text-3xl font-bold text-gray-800 mb-2">\${notes.title}</h1>
                        <p class="text-gray-600 italic">\${notes.summary}</p>
                        <div class="mt-4 text-sm text-gray-500">
                            <i class="fas fa-info-circle mr-1"></i>
                            \${notes.metadata.messageCount} messages • Processed on \${new Date(notes.metadata.processedAt).toLocaleDateString()}
                        </div>
                    </div>
                \`;
                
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
                    
                    html += \`
                        <div class="note-section mb-6 p-6 rounded-lg border-2 \${colorMap[section.type] || 'border-gray-200 bg-gray-50'}">
                            <h2 class="text-xl font-semibold text-gray-800 mb-3 flex items-center">
                                <i class="\${iconMap[section.type] || 'fas fa-bookmark text-gray-600'} mr-2"></i>
                                \${section.heading}
                            </h2>
                            <div class="prose max-w-none">
                                \${formatContent(section.content, section.type)}
                            </div>
                        </div>
                    \`;
                });
                
                content.innerHTML = html;
            }

            function formatContent(content, type) {
                if (type === 'code') {
                    const cleanContent = content.replace(/\`\`\`[\\w]*\\n?/g, '').replace(/\`\`\`$/g, '');
                    return \`<pre class="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto"><code>\${cleanContent}</code></pre>\`;
                }
                
                // Convert markdown-like formatting
                content = content.replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
                content = content.replace(/\\n/g, '<br>');
                
                return \`<div class="text-gray-700">\${content}</div>\`;
            }

            function downloadPDF() {
                if (!currentNotes) return;
                
                const element = document.getElementById('notesContent');
                const opt = {
                    margin: 1,
                    filename: \`\${currentNotes.title.substring(0, 30)}_notes.pdf\`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2 },
                    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
                };
                
                html2pdf().set(opt).from(element).save();
            }

            function downloadDOCX() {
                if (!currentNotes) return;
                
                // Simple DOCX download (in a real implementation, you'd use a proper library)
                let docContent = \`\${currentNotes.title}\\n\\n\`;
                docContent += \`\${currentNotes.summary}\\n\\n\`;
                
                currentNotes.sections.forEach(section => {
                    docContent += \`\${section.heading}\\n\`;
                    docContent += \`\${section.content}\\n\\n\`;
                });
                
                const blob = new Blob([docContent], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = \`\${currentNotes.title.substring(0, 30)}_notes.txt\`;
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
                
                document.querySelector('button[onclick="processChat()"]').parentNode.appendChild(demoButton);
            });
        </script>
    </body>
    </html>
  `)
})

export default app