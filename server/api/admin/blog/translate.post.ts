import { GoogleGenAI, Type } from '@google/genai'

interface TranslateBody {
    sourceLang: 'ro' | 'en'
    targetLang: 'ro' | 'en'
    title?: string
    shortDescription?: string
    quotes?: string
    content?: string
}

export default defineEventHandler(async (event) => {
    requireAdmin(event)

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
        throw createError({
            statusCode: 500,
            statusMessage: 'GEMINI_API_KEY is missing in environment variables.',
        })
    }

    const body = await readBody<TranslateBody>(event)
    const sourceName = body.sourceLang === 'ro' ? 'Romanian' : 'English'
    const targetName = body.targetLang === 'ro' ? 'Romanian' : 'English'

    if (!body.title?.trim() && !body.shortDescription?.trim() && !body.content?.trim()) {
        throw createError({
            statusCode: 400,
            statusMessage: `Nothing to translate. Fill in the ${sourceName} fields first.`,
        })
    }

    const ai = new GoogleGenAI({ apiKey })

    const prompt = `Translate the following cultural travel blog article fields from ${sourceName} to ${targetName}.
Rules:
- Maintain an evocative, editorial, cultural storytelling tone suitable for GhidCult (Iași cultural guide).
- Preserve ALL HTML tags, attributes, links, and formatting in "content" exactly as they are (e.g., <p>, <h2>, <h3>, <strong>, <em>, <blockquote>, <ul>, <li>, <a href="...">). Only translate the human-readable text inside the tags.
- Keep proper nouns (e.g., Iași, Copou, Palatul Culturii, Mihai Eminescu) natural and accurate in ${targetName}.
- If an input field is empty, return an empty string for that field.

Input JSON:
${JSON.stringify({
        title: body.title || '',
        shortDescription: body.shortDescription || '',
        quotes: body.quotes || '',
        content: body.content || '',
    })}`

    const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    shortDescription: { type: Type.STRING },
                    quotes: { type: Type.STRING },
                    content: { type: Type.STRING },
                },
                required: ['title', 'shortDescription', 'quotes', 'content'],
            },
        },
    })

    if (!response.text) {
        throw createError({
            statusCode: 502,
            statusMessage: 'Empty response from AI translation service.',
        })
    }

    const translated = JSON.parse(response.text) as {
        title: string
        shortDescription: string
        quotes: string
        content: string
    }

    return {
        success: true,
        translated,
    }
})