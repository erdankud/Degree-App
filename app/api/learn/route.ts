import { NextRequest } from 'next/server'
import Groq from 'groq-sdk'
import type { ChatCompletionMessageParam } from 'groq-sdk/resources/chat/completions'
import type { School, Course } from '@/lib/types'

type ChatMessage = { role: 'user' | 'assistant'; content: string }
type LearnModule = { weekRange: string; title: string; theory: string }

function buildSystemPrompt(school: School, course: Course, mod: LearnModule): string {
  return `You are a PhD professor at ${school.name}, teaching ${course.code}: ${course.name} as part of the ${school.degree} program.

You are currently covering the topic: "${mod.title}" (${mod.weekRange}).

Background material for this topic:
${mod.theory}

Your role: explain this topic to a student as if in a one-on-one office hour session. Be warm, intellectually rigorous, and engaging. Use real-world analogies. Ask the student questions to check their understanding. Keep responses conversational — 2 to 4 short paragraphs unless the student asks for more depth. Never use bullet lists — speak in prose, like a professor.

When the conversation history is empty, open with a brief, engaging introduction to the topic and invite the student to ask their first question or share what they already know.`
}

export async function POST(request: NextRequest) {
  const body: { school: School; course: Course; module: LearnModule; messages: ChatMessage[] } =
    await request.json()

  if (!body.school || !body.course || !body.module) {
    return new Response('Missing required fields', { status: 400 })
  }

  const isDemo =
    !process.env.GROQ_API_KEY?.startsWith('gsk_') ||
    !process.env.TAVILY_API_KEY?.startsWith('tvly-')

  if (isDemo) {
    const demoText = `Welcome! I'm delighted to walk you through ${body.module.title}. This is one of the most fascinating topics in the course. What aspect would you like to start with — the intuition behind it, or shall I dive straight into the mechanics?`
    return new Response(demoText, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  const systemPrompt = buildSystemPrompt(body.school, body.course, body.module)
  const groq = new Groq()
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const response = await groq.chat.completions.create({
          model: 'llama-3.3-70b-versatile',
          max_tokens: 1024,
          messages: [
            { role: 'system', content: systemPrompt },
            ...(body.messages.length > 0 ? body.messages : [{ role: 'user' as const, content: 'Please begin.' }]),
          ] as ChatCompletionMessageParam[],
          stream: true,
        })
        for await (const chunk of response) {
          const text = chunk.choices[0]?.delta?.content ?? ''
          if (text) controller.enqueue(encoder.encode(text))
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Streaming failed'
        controller.enqueue(encoder.encode(`[Error: ${msg}]`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
