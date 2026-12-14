import React from 'react';

export const OrbitalHero: React.FC = () => (
  <div className="hira-orbit-scene" aria-hidden="true">
    <div className="hira-orbit halo-orbit" />
    <div className="hira-orbit outer-orbit" />
    <div className="hira-orbit inner-orbit" />
    <div className="hira-planet">
      <span className="hira-planet-glow" />
      <span className="hira-planet-continent" />
      <span className="hira-planet-shadow" />
    </div>
    <span className="hira-orbit-moon moon-one" />
    <span className="hira-orbit-moon moon-two" />
    <span className="hira-orbit-moon moon-three" />
  </div>
);
