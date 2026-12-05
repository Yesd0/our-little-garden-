/* Family members, their garden topics, and the little topic icons. */
(function(){
  "use strict";

  /* ================= Data ================= */
  const PEOPLE = {
    parents: {
      label: "Parents",
      people: [
        {
          id: "papa",
          name: "Papa",
          role: "Garden keeper",
          quote: "Big hugs and steady hands. The whole garden is safe with you.",
          av: { type: "papa", skin: "#f0c193", hair: "#3a2a20", shirt: "#4f86c6", bg: "#d7ead0" }
        },
        {
          id: "mammy",
          name: "Mammy",
          role: "Sunshine keeper",
          quote: "You make everything bloom. The garden smiles when you’re near.",
          av: { type: "mammy", skin: "#f7cfae", hair: "#5a3826", shirt: "#e0799b", bg: "#ffdbe4" }
        }
      ]
    },
    children: {
      label: "Children",
      people: [
        {
          id: "aditya",
          name: "Aditya",
          role: "Little explorer",
          quote: "Ready to explore every corner of the garden? Off we go!",
          av: { type: "kid1", skin: "#eab98c", hair: "#241d1a", shirt: "#f2b544", bg: "#fdf2bd" }
        },
        {
          id: "arpit",
          name: "Arpit",
          role: "Tiny sprout",
          quote: "The smallest sprout grows the tallest. Hi there, Arpit!",
          av: { type: "kid2", skin: "#f2c49b", hair: "#2b211c", shirt: "#6aa9d8", bg: "#d4e8f8" }
        }
      ]
    }
  };

  /* ================= Family rating data ================= */
  const FAMILY_ORDER = ["papa", "mammy", "aditya", "arpit"];
  const PERSON_BY_ID = {};
  Object.keys(PEOPLE).forEach(groupKey => {
    PEOPLE[groupKey].people.forEach(p => { PERSON_BY_ID[p.id] = p; });
  });

  // Each person is scored on their own little set of garden things.
  const TOPICS = {
    papa: [
      { key: "flowers", label: "Flowers", icon: "flower" }
    ],
    mammy: [
      { key: "food", label: "Food", icon: "bowl" },
      { key: "health", label: "Health", icon: "heart" },
      { key: "money", label: "Money spend", icon: "coin" },
      { key: "anger", label: "Anger control", icon: "shield" },
      { key: "mind", label: "Mental health", icon: "mind" }
    ],
    aditya: [
      { key: "study", label: "Study", icon: "book" },
      { key: "play", label: "Play", icon: "ball" },
      { key: "sharing", label: "Sharing", icon: "hands" },
      { key: "listening", label: "Listening", icon: "ear" },
      { key: "helping", label: "Helping", icon: "sprout" }
    ],
    arpit: [
      { key: "study", label: "Study", icon: "book" },
      { key: "play", label: "Play", icon: "ball" },
      { key: "tidy", label: "Tidy up", icon: "broom" },
      { key: "listening", label: "Listening", icon: "ear" },
      { key: "kindness", label: "Kindness", icon: "heart" }
    ]
  };

  const TOPIC_ICON_PATHS = {
    flower: '<circle cx="12" cy="6.4" r="3.1"/><circle cx="17.2" cy="10.2" r="3.1"/><circle cx="15.2" cy="16.2" r="3.1"/><circle cx="8.8" cy="16.2" r="3.1"/><circle cx="6.8" cy="10.2" r="3.1"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
    bowl: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0Z"/><path d="M8.5 8.2c0-1.8 1.2-2.8 3.5-2.8s3.5 1 3.5 2.8"/><path d="M6 20h12"/>',
    heart: '<path d="M20.8 5.6a5 5 0 0 0-7 0L12 7.4l-1.8-1.8a5 5 0 1 0-7 7L12 21l8.8-8.4a5 5 0 0 0 0-7Z"/>',
    coin: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.5v9"/><path d="M14.6 9.4c-.6-.8-1.5-1.2-2.6-1.2-1.5 0-2.6.8-2.6 2s1.1 1.8 2.6 2 2.6.8 2.6 2-1.1 2-2.6 2c-1.1 0-2-.4-2.6-1.2"/>',
    shield: '<path d="M12 3 4.5 6v5.6c0 4.7 3.1 7.8 7.5 9.4 4.4-1.6 7.5-4.7 7.5-9.4V6Z"/><path d="m8.8 12 2.1 2.1 4.4-4.4"/>',
    mind: '<path d="M9.5 4a3 3 0 0 0-3 3 3 3 0 0 0-1 5 3 3 0 0 0 2 5h2.5V4Z"/><path d="M14.5 4a3 3 0 0 1 3 3 3 3 0 0 1 1 5 3 3 0 0 1-2 5h-2.5V4Z"/><path d="M12 4v14"/>',
    book: '<path d="M12 6c-2-1.5-4-2-7-2v13c3 0 5 .5 7 2 2-1.5 4-2 7-2V4c-3 0-5 .5-7 2Z"/><path d="M12 6v13"/>',
    ball: '<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8v16.4M3.8 12h16.4"/><path d="M6.2 6.2c2.4 2.3 3.6 5.2 3.6 8.2M17.8 6.2c-2.4 2.3-3.6 5.2-3.6 8.2"/>',
    hands: '<path d="M7 12.5l3.2 3.2 5.3-5.3"/><path d="M3.5 10.7 7.7 6.5l4.3 3 4.3-3 4.2 4.2"/>',
    ear: '<path d="M8 8.4a4 4 0 1 1 8 0c0 2-1 3-2.5 4S11 16.4 11 18.5a3 3 0 0 0 6 0"/><path d="M11 8.4a1 1 0 0 1 2 0c0 1-.8 1.2-2 1.8"/>',
    sprout: '<path d="M12 21V10"/><path d="M12 14c0-4.5 3.2-7.7 8-8 .3 5.8-3.3 9-8 8Z"/><path d="M12 17c0-3.3-2.4-5.7-6-5.8-.2 4.3 2.4 6.6 6 5.8Z"/>',
    broom: '<path d="M14.5 3.5 20.5 9.5"/><path d="m11.7 6.3 6 6"/><path d="M17.7 12.3 12 18l-6-6 5.7-5.7Z"/><path d="M8.3 16.3 5 21"/>'
  };

  const TOPIC_ICON_LABELS = {
    flower: "Flower", bowl: "Bowl", heart: "Heart", coin: "Coin",
    shield: "Shield", mind: "Mind", book: "Book", ball: "Ball",
    hands: "Hands", ear: "Ear", sprout: "Sprout", broom: "Broom"
  };

  const TOPIC_ICON_KEYS = Object.keys(TOPIC_ICON_PATHS);

  window.GardenData = {
    PEOPLE, FAMILY_ORDER, PERSON_BY_ID, TOPICS,
    TOPIC_ICON_PATHS, TOPIC_ICON_LABELS, TOPIC_ICON_KEYS
  };
})();
