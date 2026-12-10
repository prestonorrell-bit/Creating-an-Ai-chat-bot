
// Import the Hugging Face library.
import { InferenceClient } from '@huggingface/inference';

// Get DOM elements
const chatDisplay = document.getElementById('chat-display');
const userInput = document.getElementById('user-input');
const sendButton = document.getElementById('send-button');
const loading = document.getElementById('loading');
const promptTemplate = document.getElementById('prompt-template');

// Connect to Hugging Face using the key from your .env file
const hf = new InferenceClient(import.meta.env.VITE_HF_API_KEY);

// The model that answers, and the instructions that give it its role.
const MODEL = 'openai/gpt-oss-20b';
const SYSTEM_PROMPT = 'You are a helpful study coach for student-athletes. Help students balance homework, studying, sports practices, games, and personal time. Give realistic schedules, simple study tips, and advice for staying organized. Keep your answers clear, encouraging, and easy to understand. Never encourage students to sacrifice sleep or their health for school or sports.';

// Everything said so far, so the AI remembers the conversation
let conversationHistory = [
  { role: 'system', content: SYSTEM_PROMPT }
];

// Add a message bubble to the chat
function addMessage(content, isUser) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
  messageDiv.textContent = content;
  chatDisplay.appendChild(messageDiv);
  chatDisplay.scrollTop = chatDisplay.scrollHeight;
  return messageDiv;
}

async function sendMessage() {
  const userMessage = userInput.value.trim();
  if (!userMessage) return;

  // Clear the welcome message the first time the user sends something
  const welcome = document.getElementById('welcome-message');
  if (welcome) welcome.remove();

  addMessage(userMessage, true);
  conversationHistory.push({ role: 'user', content: userMessage });

  userInput.value = '';
  loading.style.display = 'block';
  sendButton.disabled = true;

  try {
    let aiResponse = '';
    let aiMessageDiv = null;

    const stream = hf.chatCompletionStream({
      model: MODEL,
      messages: conversationHistory,
      max_tokens: 500
    });

    // The response arrives a few words at a time, so paint each chunk as it lands.
    for await (const chunk of stream) {
      const content = chunk.choices?.[0]?.delta?.content;
      if (content) {
        if (!aiMessageDiv) aiMessageDiv = addMessage('', false);
        aiResponse += content;
        aiMessageDiv.innerHTML = DOMPurify.sanitize(marked.parse(aiResponse));
        chatDisplay.scrollTop = chatDisplay.scrollHeight;
      }
    }

    if (aiResponse) {
    aiMessageDiv.textContent = aiResponse;
    }
  } catch (error) {
    console.error('Error:', error);
    addMessage('Sorry, there was an error. Please try again.', false);
  } finally {
    loading.style.display = 'none';
    sendButton.disabled = false;
    userInput.focus();
  }
}

// Event listeners
sendButton.addEventListener('click', sendMessage);

// Enter sends the message, Shift+Enter starts a new line
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// Click the suggested prompt to load it into the input
promptTemplate.addEventListener('click', () => {
  userInput.value = promptTemplate.textContent;
  userInput.focus();
});
