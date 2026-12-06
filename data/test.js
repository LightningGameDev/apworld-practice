// Today's test. Never put answers in this file: anyone can read it.
window.TEST = {
  id: "DEMO-01",
  date: "2026-12-04",
  title: "Demo test (not logged)",
  sections: [
    {
      type: "mcq", name: "MCQ", minutes: 3,
      sources: {
        s1: { label: "Passage written for practice, not a historical source",
              text: "Under the Song dynasty, officials chosen through examinations staffed a growing bureaucracy. Farmers planting fast-ripening rice helped feed expanding cities, and printed books spread both farming advice and Confucian learning." }
      },
      questions: [
        { source: "s1", prompt: "Which development most directly supported the growth of cities described in the passage?",
          choices: ["The spread of Champa rice", "The introduction of maize from the Americas", "The end of the civil service examinations", "A ban on trade along the Grand Canal"] },
        { source: "s1", prompt: "The method of choosing officials described in the passage drew most heavily on which tradition?",
          choices: ["Legalism", "Confucianism", "Daoism", "Islam"] },
        { source: "s1", prompt: "Which of the following best explains a limit on social mobility through the examinations?",
          choices: ["Only Buddhist monks could take them", "Preparation took time and money that wealthier families more often had", "Officials were chosen only by military victories", "Printing made books harder to obtain"] }
      ]
    },
    {
      type: "saq", name: "SAQ", minutes: 13,
      source: { label: "Passage written for practice, not a historical source",
                text: "Historians often describe Song China as a society where learning and commerce reinforced each other. The state relied on educated officials, while rising farm output and new technologies allowed more people to live in towns and trade." },
      parts: [
        "Identify ONE way the Song state used Confucian ideas to govern.",
        "Explain ONE development that increased economic production in China in the period c. 1200 to c. 1450.",
        "Explain ONE difference between how Song China and another state of the period c. 1200 to c. 1450 maintained power."
      ]
    }
  ]
};
