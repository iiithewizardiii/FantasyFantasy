import OpenAI from "openai";

// Reference blueprint: javascript_openai
// The newest OpenAI model is "gpt-5" which was released August 7, 2025. Do not change this unless explicitly requested by the user

export const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export const AI_MODEL = "gpt-5";
