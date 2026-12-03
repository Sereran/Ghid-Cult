export type ArticleStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export interface ArticleRecord {
    id: string
    slug: string
    title: string
    titleEn?: string | null
    category: string
    imageUrl: string
    videoUrl?: string | null
    shortDescription: string
    shortDescriptionEn?: string | null
    content: string
    contentEn?: string | null
    quotes?: string | null
    quotesEn?: string | null
    readTime: string
    isFeatured: boolean
    status: ArticleStatus
    publishedAt?: string | null
    createdAt: string
    updatedAt: string
    authorId?: string | null
    tourId?: string | null
    author?: {
        id: string
        fullName: string
        email: string
    }
    tour?: {
        id: string
        title: string
        slug: string
        price?: string | number
        imageUrl?: string
    } | null
}

export interface CreateArticleInput {
    title: string
    titleEn?: string
    slug?: string
    category: string
    imageUrl: string
    videoUrl?: string
    tourId?: string
    shortDescription: string
    shortDescriptionEn?: string
    content: string
    contentEn?: string
    quotes?: string
    quotesEn?: string
    isFeatured?: boolean
    status?: ArticleStatus
}

export const BLOG_CATEGORIES = [
    'Symbolic Iași',
    'Initiatic Iași',
    'Enlightenment Iași',
    'Esoteric Iași'
] as const