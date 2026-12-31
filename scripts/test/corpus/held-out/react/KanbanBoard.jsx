import React, { useEffect, useReducer, useRef, useState } from 'react';
import { DndContext, closestCorners } from '@dnd-kit/core';
import clsx from 'clsx';
import { FiX, FiEdit2, FiPlus } from 'react-icons/fi';
import './board.css';

const COLUMNS = ['Todo', 'Doing', 'Done'];

function reducer(state, action) {
  switch (action.type) {
    case 'loaded':
      return { ...state, cards: action.cards, status: 'ready' };
    case 'removed':
      return { ...state, cards: state.cards.filter(c => c.id !== action.id) };
    default:
      return state;
  }
}

export default function KanbanBoard({ boardId, onCardOpen }) {
  const [state, dispatch] = useReducer(reducer, { cards: [], status: 'loading' });
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    let ignore = false;
    fetch(`/api/boards/${boardId}/cards`)
      .then(r => r.json())
      .then(cards => { if (!ignore) dispatch({ type: 'loaded', cards }); });
    return () => { ignore = true; };
  }, [boardId]);

  const deleteCard = async (id) => {
    await fetch(`/api/cards/${id}`, { method: 'DELETE' });
    dispatch({ type: 'removed', id });
  };

  const clearDone = () => {
    if (window.confirm('Delete all finished cards?')) {
      fetch(`/api/boards/${boardId}/done`, { method: 'DELETE' });
    }
  };

  if (state.status === 'loading') return <p>Loading board…</p>;

  return (
    <DndContext collisionDetection={closestCorners}>
      <div className="board">
        {COLUMNS.map(column => (
          <section key={column} className="column">
            <h2>{column}</h2>
            {state.cards.filter(c => c.column === column).map(card => (
              <div key={card.id} className={clsx('card', { urgent: card.due < Date.now() })} onClick={() => onCardOpen(card)}>
                <img src={card.assignee.avatar} className="avatar" />
                <p>{card.title}</p>
                <button className="icon" onClick={(e) => { e.stopPropagation(); onCardOpen(card); }}><FiEdit2 /></button>
                <button className="icon" title="Delete card" onClick={(e) => { e.stopPropagation(); deleteCard(card.id); }}><FiX /></button>
              </div>
            ))}
          </section>
        ))}
      </div>
      <form onSubmit={e => { e.preventDefault(); inputRef.current.focus(); }}>
        <label className="visually-hidden" htmlFor="new-card">New card</label>
        <input id="new-card" ref={inputRef} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Write a card title" />
        <button type="submit" aria-label="Add card"><FiPlus /></button>
        <button type="button" onClick={clearDone}>Clear done</button>
      </form>
    </DndContext>
  );
}
