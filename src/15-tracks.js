'use strict';
// The recorded songs of the car radio, one file each in radio/<station>/<id>.mp3, `d` long in seconds.
// Written by `node tools/radio.mjs import` from gemini/radio/songs.md. Do not edit by hand.
const TRACKS = [
  { st: "hiphop", id: "pop-the-shell", title: "Pop the Shell", by: "Barnaby", d: 163.9 },
  { st: "fusion", id: "harbour-bells-at-dawn", title: "Harbour Bells at Dawn", by: "The Harbour Quartet", d: 136.9 },
  { st: "rock", id: "king-of-the-herrings", title: "King of the Herrings", by: "Saltmere", d: 178.7 },
  { st: "hiphop", id: "it-went-dark-on-my-watch", title: "It Went Dark on My Watch", by: "Wren", d: 157.6 },
  { st: "fusion", id: "high-tide-departure", title: "High Tide Departure", by: "The Harbour Quartet", d: 178.1 },
  { st: "rock", id: "ring-it-once-again", title: "Ring It Once Again", by: "Saltmere", d: 177.8 },
  { st: "hiphop", id: "ring-for-the-deep", title: "Ring for the Deep", by: "Two Old Bells", d: 173 },
  { st: "rock", id: "the-gardener", title: "The Gardener", by: "Stiltwalker", d: 177.6 },
  { st: "rock", id: "nobody-in-the-dress", title: "Nobody in the Dress", by: "The Hollow Divers", d: 160.4 },
  { st: "rock", id: "remember-the-eye", title: "Remember the Eye", by: "The Yearlings", d: 174.5 },
  { st: "rock", id: "down-on-the-chain", title: "Down on the Chain", by: "Wild Peal", d: 178.2 },
  { st: "rock", id: "the-toll-of-the-sunken-stair", title: "The Toll of the Sunken Stair", by: "Bellwether", d: 176.1 },
];
