<script setup lang="ts">
import { ref } from 'vue'
import { ArrowLeft, Loader2, Sparkles } from '@lucide/vue'
import { BLOG_CATEGORIES, type ArticleRecord } from '~/data/blog'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Edit Article | Admin' })

const route = useRoute()
const articleId = route.params.id as string

const { data: toursData } = await useFetch<{ success: boolean; tours: any[] }>('/api/admin/tours?isActive=true')
const availableTours = computed(() => toursData.value?.tours || [])

const { data: articleData, pending } = await useFetch<{ success: boolean; article: ArticleRecord }>(`/api/admin/blog/${articleId}`)

const submitting = ref(false)
const article = computed(() => articleData.value?.article)

const activeLang = ref<'ro' | 'en'>('ro')
const form = ref({
  title: article.value?.title || '',
  titleEn: article.value?.titleEn || '',
  category: article.value?.category || 'History',
  imageUrl: article.value?.imageUrl || '',
  tourId: article.value?.tourId || '',
  shortDescription: article.value?.shortDescription || '',
  shortDescriptionEn: article.value?.shortDescriptionEn || '',
  quotes: article.value?.quotes || '',
  quotesEn: article.value?.quotesEn || '',
  content: article.value?.content || '',
  contentEn: article.value?.contentEn || '',
  status: article.value?.status || 'PUBLISHED',
})

watch(article, (val) => {
  if (val) {
    form.value = {
      title: val.title,
      titleEn: val.titleEn || '',
      category: val.category,
      imageUrl: val.imageUrl,
      tourId: val.tourId || '',
      shortDescription: val.shortDescription,
      shortDescriptionEn: val.shortDescriptionEn || '',
      quotes: val.quotes || '',
      quotesEn: val.quotesEn || '',
      content: val.content,
      contentEn: val.contentEn || '',
      status: val.status,
    }
  }
}, { immediate: true })

const hasEnglishTranslation = computed(() =>
  Boolean(form.value.titleEn?.trim() || form.value.shortDescriptionEn?.trim())
)

const copyRomanianToEnglish = () => {
  if (
    (form.value.titleEn || form.value.contentEn) &&
    !confirm('Overwrite existing English text with the Romanian version?')
  ) {
    return
  }
  form.value.titleEn = form.value.title
  form.value.shortDescriptionEn = form.value.shortDescription
  form.value.quotesEn = form.value.quotes
  form.value.contentEn = form.value.content
}

const translating = ref(false)

const translateWithAI = async (direction: 'ro-to-en' | 'en-to-ro') => {
  const isToEn = direction === 'ro-to-en'
  const hasTargetContent = isToEn
    ? Boolean(form.value.titleEn?.trim() || form.value.shortDescriptionEn?.trim())
    : Boolean(form.value.title?.trim() || form.value.shortDescription?.trim())

  if (
    hasTargetContent &&
    !confirm(`Overwrite existing ${isToEn ? 'English' : 'Romanian'} text with AI translation?`)
  ) {
    return
  }

  translating.value = true
  try {
    const res = await $fetch<{
      success: boolean
      translated: { title: string; shortDescription: string; quotes: string; content: string }
    }>('/api/admin/blog/translate', {
      method: 'POST',
      body: isToEn
        ? {
            sourceLang: 'ro',
            targetLang: 'en',
            title: form.value.title,
            shortDescription: form.value.shortDescription,
            quotes: form.value.quotes,
            content: form.value.content,
          }
        : {
            sourceLang: 'en',
            targetLang: 'ro',
            title: form.value.titleEn,
            shortDescription: form.value.shortDescriptionEn,
            quotes: form.value.quotesEn,
            content: form.value.contentEn,
          },
    })

    if (isToEn) {
      form.value.titleEn = res.translated.title
      form.value.shortDescriptionEn = res.translated.shortDescription
      form.value.quotesEn = res.translated.quotes
      form.value.contentEn = res.translated.content
    } else {
      form.value.title = res.translated.title
      form.value.shortDescription = res.translated.shortDescription
      form.value.quotes = res.translated.quotes
      form.value.content = res.translated.content
    }
  } catch (err: any) {
    alert(err.data?.statusMessage || 'AI translation failed.')
  } finally {
    translating.value = false
  }
}

const updateArticle = async () => {
  submitting.value = true
  try {
    await $fetch(`/api/admin/blog/${articleId}`, {
      method: 'PATCH',
      body: {
        ...form.value,
        tourId: form.value.tourId || null,
      },
    })
    return navigateTo('/admin/blog')
  } catch (err: any) {
    alert(err.data?.statusMessage || 'Failed to update article.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div v-if="!pending && article" class="max-w-4xl space-y-6 text-white pb-16">
    <!-- Top Header -->
    <div class="flex items-center justify-between gap-4 border-b border-white/5 pb-4">
      <div class="flex items-center gap-3 min-w-0">
        <NuxtLink to="/admin/blog" class="p-2 rounded-lg border border-white/10 text-white/50 hover:text-white transition-colors shrink-0">
          <ArrowLeft :size="16" />
        </NuxtLink>
        <div class="min-w-0">
          <p class="text-[10px] tracking-widest uppercase text-white/30">Edit Article</p>
          <h1 class="text-2xl font-bold truncate max-w-md">
            {{ (activeLang === 'en' && form.titleEn) ? form.titleEn : form.title }}
          </h1>
        </div>
      </div>

      <div class="flex items-center gap-3 shrink-0">
        <!-- Language Switcher -->
        <div class="flex items-center bg-[#18181b] border border-white/10 rounded-xl p-1">
          <button
            type="button"
            @click="activeLang = 'ro'"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-bold transition-colors',
              activeLang === 'ro' ? 'bg-emerald-500 text-black' : 'text-white/60 hover:text-white'
            ]"
          >
            RO
          </button>
          <button
            type="button"
            @click="activeLang = 'en'"
            :class="[
              'flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-colors',
              activeLang === 'en' ? 'bg-emerald-500 text-black' : 'text-white/60 hover:text-white'
            ]"
          >
            <span>EN</span>
            <span
              :class="[
                'w-1.5 h-1.5 rounded-full',
                hasEnglishTranslation
                  ? activeLang === 'en' ? 'bg-black' : 'bg-emerald-400'
                  : 'bg-white/25'
              ]"
            />
          </button>
        </div>

        <select v-model="form.status" class="bg-[#18181b] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none">
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
        </select>

        <button 
          @click="updateArticle" 
          :disabled="submitting"
          class="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-5 py-2 rounded-xl text-xs transition-colors disabled:opacity-50"
        >
          <Loader2 v-if="submitting" :size="14" class="animate-spin" />
          {{ submitting ? 'Updating…' : 'Save Changes' }}
        </button>
      </div>
    </div>

    <!-- Translation Helper Bar -->
    <div
      v-if="activeLang === 'en' || hasEnglishTranslation"
      class="flex flex-wrap items-center justify-between gap-4 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl px-5 py-3 mb-6 text-xs"
    >
      <span class="text-emerald-200">
        <template v-if="activeLang === 'en'">
          Editing <strong>English</strong> version — translate automatically or leave blank to fall back to Romanian.
        </template>
        <template v-else>
          Editing <strong>Romanian</strong> version — you can also translate from your English draft.
        </template>
      </span>

      <div class="flex items-center gap-2 shrink-0">
        <button
          v-if="activeLang === 'en'"
          type="button"
          :disabled="translating"
          @click="copyRomanianToEnglish"
          class="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 font-semibold transition-colors disabled:opacity-50"
        >
          Copy RO Text
        </button>

        <button
          type="button"
          :disabled="translating"
          @click="translateWithAI(activeLang === 'en' ? 'ro-to-en' : 'en-to-ro')"
          class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold transition-colors disabled:opacity-50"
        >
          <Loader2 v-if="translating" :size="13" class="animate-spin" />
          <Sparkles v-else :size="13" />
          <span>
            {{
              translating
                ? 'Translating…'
                : activeLang === 'en'
                  ? 'Translate from RO with AI'
                  : 'Translate from EN with AI'
            }}
          </span>
        </button>
      </div>
    </div>

    <!-- Title & Category -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">
          {{ activeLang === 'ro' ? 'Title (RO) *' : 'Title (EN)' }}
        </label>
        <input
          v-if="activeLang === 'ro'"
          v-model="form.title"
          type="text"
          class="w-full bg-white/[0.02] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400"
        />
        <input
          v-else
          v-model="form.titleEn"
          type="text"
          placeholder="English title (Optional)"
          class="w-full bg-white/[0.02] border border-emerald-400/30 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400"
        />
      </div>

      <div>
        <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">Category *</label>
        <select v-model="form.category" class="w-full bg-[#18181b] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400">
          <option v-for="cat in BLOG_CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
        </select>
      </div>
    </div>

    <!-- Banner Image & Linked Tour -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <BannerImageUploader
          v-model="form.imageUrl"
          :title="(activeLang === 'en' && form.titleEn) ? form.titleEn : form.title"
          :category="form.category"
        />
      </div>
      <div>
        <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">Linked Tour</label>
        <select v-model="form.tourId" class="w-full bg-[#18181b] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400">
          <option value="">-- No Tour Linked --</option>
          <option v-for="t in availableTours" :key="t.id" :value="t.id">{{ t.title }}</option>
        </select>
      </div>
    </div>

    <!-- Short Description -->
    <div>
      <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">
        {{ activeLang === 'ro' ? 'Short Description (RO) *' : 'Short Description (EN)' }}
      </label>
      <textarea
        v-if="activeLang === 'ro'"
        v-model="form.shortDescription"
        rows="2"
        class="w-full bg-white/[0.02] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 resize-none"
      />
      <textarea
        v-else
        v-model="form.shortDescriptionEn"
        rows="2"
        placeholder="English short description (Optional)"
        class="w-full bg-white/[0.02] border border-emerald-400/30 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 resize-none"
      />
    </div>

    <!-- Pull Quote -->
    <div>
      <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">
        {{ activeLang === 'ro' ? 'Pull Quote (RO)' : 'Pull Quote (EN)' }}
      </label>
      <input
        v-if="activeLang === 'ro'"
        v-model="form.quotes"
        type="text"
        class="w-full bg-white/[0.02] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400"
      />
      <input
        v-else
        v-model="form.quotesEn"
        type="text"
        placeholder="English pull quote (Optional)"
        class="w-full bg-white/[0.02] border border-emerald-400/30 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400"
      />
    </div>

    <!-- Content (Tiptap) -->
    <div>
      <label class="block text-xs uppercase tracking-wider text-white/40 mb-2 font-semibold">
        {{ activeLang === 'ro' ? 'Content (RO)' : 'Content (EN)' }}
      </label>
      <div class="border border-white/10 rounded-xl overflow-hidden bg-white/[0.01]">
        <RichTextEditor v-if="activeLang === 'ro'" v-model="form.content" />
        <RichTextEditor v-else v-model="form.contentEn" />
      </div>
    </div>
  </div>
</template>