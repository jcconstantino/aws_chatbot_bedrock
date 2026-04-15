import React, { useState, useRef, useEffect, useCallback } from 'react';
import './HrisChatbot.css';

const FAQ_QUESTIONS = [
  'How do I apply for leave?',
  'What are the company health benefits?',
  'How do I view my payslip?',
];

export default function HrisChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { type: 'bot', html: `Hello! 👋 I'm <b>HRIS Assistant</b>, your HR support chatbot. I can help you with leave policies, payroll questions, benefits, company policies, and more.<br/><br/>Choose a question below or type your own!` },
  ]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const bottomRef = useRef(null);

  const API_URL = 'https://nfu1tl540h.execute-api.us-east-1.amazonaws.com/prod/query';

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(scrollToBottom, [messages, typing, scrollToBottom]);

  const sendQuery = async (text) => {
    setTyping(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text, sessionId }),
      });
      const data = await res.json();
      setTyping(false);
      if (data.answer) {
        setSessionId(data.sessionId);
        let html = data.answer.replace(/\n/g, '<br/>');
        if (data.citations && data.citations.length > 0) {
          html += '<br/><br/>📎 <b>Sources:</b><br/>';
          data.citations.forEach(url => {
            html += `• <a href="${url}" target="_blank">${url}</a><br/>`;
          });
        }
        setMessages(prev => [...prev, { type: 'bot', html }]);
      } else {
        setMessages(prev => [...prev, { type: 'bot', html: data.error || 'Sorry, something went wrong.' }]);
      }
    } catch (err) {
      setTyping(false);
      setMessages(prev => [...prev, { type: 'bot', html: 'Sorry, I could not reach the server. Please try again.' }]);
    }
  };

  const handleFaq = (index) => {
    const question = FAQ_QUESTIONS[index];
    setMessages(prev => [...prev, { type: 'user', text: question }]);
    sendQuery(question);
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;
    setMessages(prev => [...prev, { type: 'user', text }]);
    setInput('');
    sendQuery(text);
  };

  return (
    <>
      {!open && (
        <div className="hris-tooltip" onClick={() => setOpen(true)}>
          Need HR help? Ask me! 💬
        </div>
      )}

      <button
        className={`hris-fab ${open ? 'fab-hidden' : ''}`}
        onClick={() => setOpen(true)}
        aria-label="Open HRIS Chatbot"
      >
        <svg viewBox="0 0 24 24" fill="#fff" width="30" height="30">
          <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/>
          <path d="M12 10c.55 0 1-.45 1-1s-.45-1-1-1-1 .45-1 1 .45 1 1 1zm-4 0c.55 0 1-.45 1-1s-.45-1-1-1-1 .45-1 1 .45 1 1 1zm8 0c.55 0 1-.45 1-1s-.45-1-1-1-1 .45-1 1 .45 1 1 1z"/>
        </svg>
        <span className="fab-badge">3</span>
      </button>

      <div className={`hris-panel ${open ? 'panel-open' : 'panel-closed'}`}>
        <div className="hris-header">
          <div className="hris-avatar">💼</div>
          <div className="hris-info">
            <h3>HRIS Assistant</h3>
            <p>HR Support Chatbot</p>
          </div>
          <button className="hris-close" onClick={() => setOpen(false)} aria-label="Close">✕</button>
        </div>

        <div className="hris-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`msg ${msg.type}`}>
              {msg.type === 'bot' && <span className="msg-sender">HRIS Assistant</span>}
              {msg.type === 'bot'
                ? <span dangerouslySetInnerHTML={{ __html: msg.html }} />
                : <span>{msg.text}</span>
              }
            </div>
          ))}
          {typing && (
            <div className="msg bot">
              <div className="typing-dots"><span/><span/><span/></div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="hris-faq">
          <p className="faq-label">Frequently Asked Questions</p>
          {FAQ_QUESTIONS.map((question, i) => (
            <button key={i} className="faq-btn" onClick={() => handleFaq(i)}>
              💬 {question}
            </button>
          ))}
        </div>

        <div className="hris-input-bar">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            placeholder="Ask an HR question..."
          />
          <button onClick={handleSend} aria-label="Send">
            <svg viewBox="0 0 24 24" fill="#fff" width="18" height="18"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
          </button>
        </div>
      </div>
    </>
  );
}
