import { describe, it, expect } from "vitest";
import { generateDailyChallenge } from "./quiz-generator";

describe("Daily Challenge System", () => {
  describe("generateDailyChallenge", () => {
    it("should generate 10 questions by default", () => {
      const challenge = generateDailyChallenge();
      expect(challenge.questions.length).toBe(10);
    });

    it("should include date string in challenge", () => {
      const challenge = generateDailyChallenge();
      expect(challenge.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it("should accept a specific date string", () => {
      const challenge = generateDailyChallenge("2025-06-15");
      expect(challenge.date).toBe("2025-06-15");
    });

    it("should generate consistent questions for the same date", () => {
      const dateStr = "2025-06-15";
      const challenge1 = generateDailyChallenge(dateStr);
      const challenge2 = generateDailyChallenge(dateStr);
      
      expect(challenge1.date).toBe(challenge2.date);
      expect(challenge1.questions.length).toBe(challenge2.questions.length);
      expect(challenge1.difficulty).toBe(challenge2.difficulty);
      
      // Questions should be the same for the same date
      for (let i = 0; i < challenge1.questions.length; i++) {
        expect(challenge1.questions[i].question).toBe(challenge2.questions[i].question);
        expect(challenge1.questions[i].correctAnswer).toBe(challenge2.questions[i].correctAnswer);
      }
    });

    it("should generate different questions for different dates", () => {
      const challenge1 = generateDailyChallenge("2025-06-15");
      const challenge2 = generateDailyChallenge("2025-06-16");
      
      // At least some questions should be different
      let differentCount = 0;
      for (let i = 0; i < challenge1.questions.length; i++) {
        if (challenge1.questions[i].question !== challenge2.questions[i].question) {
          differentCount++;
        }
      }
      expect(differentCount).toBeGreaterThan(0);
    });

    it("should include all required question fields", () => {
      const challenge = generateDailyChallenge();
      
      for (const question of challenge.questions) {
        expect(question).toHaveProperty("question");
        expect(question).toHaveProperty("correctAnswer");
        expect(question).toHaveProperty("type");
        expect(question).toHaveProperty("difficulty");
        expect(question).toHaveProperty("loreEntryId");
        expect(question).toHaveProperty("points");
        
        expect(typeof question.question).toBe("string");
        expect(typeof question.correctAnswer).toBe("string");
        expect(["multiple_choice", "true_false", "fill_blank"]).toContain(question.type);
        expect(["acolyte", "knight", "wizard"]).toContain(question.difficulty);
      }
    });

    it("should include difficulty and time limit", () => {
      const challenge = generateDailyChallenge();
      
      expect(["acolyte", "knight", "wizard"]).toContain(challenge.difficulty);
      expect(typeof challenge.timeLimit).toBe("number");
      expect(challenge.timeLimit).toBeGreaterThan(0);
    });

    it("should have harder difficulty on weekends", () => {
      // Saturday (2025-06-14) should be wizard
      const saturdayChallenge = generateDailyChallenge("2025-06-14");
      expect(saturdayChallenge.difficulty).toBe("wizard");
      
      // Sunday (2025-06-15) should be wizard
      const sundayChallenge = generateDailyChallenge("2025-06-15");
      expect(sundayChallenge.difficulty).toBe("wizard");
      
      // Monday (2025-06-16) should be acolyte
      const mondayChallenge = generateDailyChallenge("2025-06-16");
      expect(mondayChallenge.difficulty).toBe("acolyte");
    });

    it("should have options for multiple choice questions", () => {
      const challenge = generateDailyChallenge();
      
      for (const question of challenge.questions) {
        if (question.type === "multiple_choice") {
          expect(question.options).toBeDefined();
          expect(Array.isArray(question.options)).toBe(true);
          expect(question.options!.length).toBeGreaterThanOrEqual(2);
          expect(question.options).toContain(question.correctAnswer);
        }
      }
    });

    it("should calculate total possible points", () => {
      const challenge = generateDailyChallenge();
      const totalPoints = challenge.questions.reduce((sum, q) => sum + q.points, 0);
      
      // With 10 questions, total depends on difficulty and question types
      // Acolyte: true_false=5, multiple_choice=10, fill_blank=15 → min ~50
      // Wizard: true_false=15, multiple_choice=30, fill_blank=40 → max ~400
      expect(totalPoints).toBeGreaterThanOrEqual(50);
      expect(totalPoints).toBeLessThanOrEqual(400);
    });

    it("should have appropriate time limits based on difficulty", () => {
      // Acolyte = 45s, Knight = 30s, Wizard = 20s
      const mondayChallenge = generateDailyChallenge("2025-06-16"); // acolyte
      expect(mondayChallenge.timeLimit).toBe(45);
      
      const saturdayChallenge = generateDailyChallenge("2025-06-14"); // wizard
      expect(saturdayChallenge.timeLimit).toBe(20);
    });
  });
});
