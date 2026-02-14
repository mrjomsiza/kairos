// =============================
// Workspaces.jsx
// =============================
import React from "react";
import './Workspaces.css';

export default function Workspaces() {
  return (
      <div className="phone">
        {/* Top Bar */}
        <div className="top-bar">
          <div className="logo">✺</div>
          <div className="top-actions">
            <button className="icon-btn">🔔</button>
            <button className="icon-btn">⚙️</button>
            <img
              className="avatar"
              src="https://i.pravatar.cc/40"
              alt="user"
            />
          </div>
        </div>

        {/* Hero */}
        <div className="hero">
          <img
            src="https://images.unsplash.com/photo-1604147706283-d7119b5b822c"
            alt="aircraft"
          />
          <div className="pin pin-1">Frame<br/><span>Aluminum</span></div>
          <div className="pin pin-2">SUPERNAL</div>
        </div>

        {/* Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Status</h3>
              <p className="status">Active <span className="dot" /></p>
            </div>
            <button className="menu">⋮</button>
          </div>

          <div className="card-row">
            <span>Passenger</span>
            <strong>1 Pilot + 4 Passengers</strong>
          </div>

          <div className="card-row">
            <span>Empty Weight</span>
            <strong>~860 Kg</strong>
          </div>

          <div className="card-row">
            <span>Battery System</span>
            <strong>Modular</strong>
          </div>

          <button className="cta">
            Battery System
            <span>→</span>
          </button>
        </div>
      </div>
  );
}
