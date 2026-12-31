import React, { useState, useEffect } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa';
import styled from 'styled-components';

// TODO: replace the <img src="/old-logo.png"> in the header once design is done
const Toolbar = styled.div`
  display: flex;
  gap: 8px;
`;

const NoteInput = styled.textarea`
  width: 100%;
  border: 1px solid #ddd;
  font-size: 14px;
  &:focus {
    outline: none;
  }
`;

const RoundButton = styled.button`
  border-radius: 999px;
  outline: none;
  &:focus-visible {
    box-shadow: 0 0 0 3px rgba(66, 133, 244, 0.6);
  }
`;

const Meta = styled.span`
  font-size: 10px;
  color: #999;
`;

function Notes() {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('notes');
    if (saved) setNotes(JSON.parse(saved));
  }, []);

  const addNote = () => {
    if (text.trim() === '') {
      alert('Please write something first!');
      return;
    }
    setNotes([...notes, { id: Date.now(), text, createdAt: new Date() }]);
    setText('');
  };

  const deleteNote = (id) => {
    setNotes(notes.filter(note => note.id !== id));
  };

  const clearAll = () => {
    if (window.confirm('Delete all notes?')) {
      setNotes([]);
    }
  };

  return (
    <div className="app">
      <h1>My Notes</h1>
      <Toolbar>
        <NoteInput value={text} onChange={e => setText(e.target.value)} placeholder="Take a note..." />
        <RoundButton onClick={addNote}><FaPlus /></RoundButton>
      </Toolbar>
      {notes.length === 0 ? (
        <p>No notes yet. Write your first one above.</p>
      ) : (
        <div className="grid">
          {notes.map(note => (
            <div key={note.id} className="note">
              <p>{note.text}</p>
              <Meta>{note.createdAt.toLocaleString()}</Meta>
              <button className="delete" onClick={() => deleteNote(note.id)}>
                <FaTrash />
              </button>
            </div>
          ))}
        </div>
      )}
      {notes.length > 0 && <button onClick={clearAll}>Clear all notes</button>}
    </div>
  );
}

export default Notes;
