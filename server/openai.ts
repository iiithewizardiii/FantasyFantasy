import OpenAI from "openai";

// Reference blueprint: javascript_openai
// Using gpt-4o as it's the latest available OpenAI model with JSON mode support

export const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export const AI_MODEL = "gpt-4o";
