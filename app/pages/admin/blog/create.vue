<script setup lang="ts">
import { reactive, ref, computed } from 'vue'
import { ArrowLeft, Loader2, ChevronDown, ChevronUp, Sparkles } from '@lucide/vue'
import { BLOG_CATEGORIES } from '~/data/blog'

definePageMeta({ layout: 'admin' })

useHead({ title: 'New Article | Admin' })

// Fetch active tours to link a tour
const { data: toursData } = await useFetch<{ success: boolean; tours: any[] }>('/api/admin/tours?isActive=true')
const availableTours = computed(() => toursData.value?.tours || [])

const submitting = ref(false)
const showMetaSettings = ref(true)

const activeLang = ref<'ro' | 'en'>('ro')
const form = reactive({
  title: '',
  titleEn: '',
  slug: '',
  category: 'Symbolic Iași',
  imageUrl: '',
  shortDescription: '',
  shortDescriptionEn: '',
  tourId: '',
  quotes: '',
  quotesEn: '',
  content: '<p>Începe sa scrii documentul aici...</p>',
  contentEn: '<p>Start typing your document here...</p>',
  isFeatured: false,
  status: 'PUBLISHED' as 'PUBLISHED' | 'DRAFT',
})

const hasEnglishTranslation = computed(() =>
  Boolean(form.titleEn?.trim() || form.shortDescriptionEn?.trim())
)

const copyRomanianToEnglish = () => {
  if (
    (form.titleEn || form.contentEn) &&
    !confirm('Overwrite existing English text with the Romanian version?')
  ) {
    return
  }
  form.titleEn = form.title
  form.shortDescriptionEn = form.shortDescription
  form.quotesEn = form.quotes
  form.contentEn = form.content
}

const translating = ref(false)

const translateWithAI = async (direction: 'ro-to-en' | 'en-to-ro') => {
  const isToEn = direction === 'ro-to-en'
  const hasTargetContent = isToEn
    ? Boolean(form.titleEn?.trim() || form.shortDescriptionEn?.trim())
    : Boolean(form.title?.trim() || form.shortDescription?.trim())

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
            title: form.title,
            shortDescription: form.shortDescription,
            quotes: form.quotes,
            content: form.content,
          }
        : {
            sourceLang: 'en',
            targetLang: 'ro',
            title: form.titleEn,
            shortDescription: form.shortDescriptionEn,
            quotes: form.quotesEn,
            content: form.contentEn,
          },
    })

    if (isToEn) {
      form.titleEn = res.translated.title
      form.shortDescriptionEn = res.translated.shortDescription
      form.quotesEn = res.translated.quotes
      form.contentEn = res.translated.content
    } else {
      form.title = res.translated.title
      form.shortDescription = res.translated.shortDescription
      form.quotes = res.translated.quotes
      form.content = res.translated.content
    }
  } catch (err: any) {
    alert(err.data?.statusMessage || 'AI translation failed.')
  } finally {
    translating.value = false
  }
}

const saveArticle = async () => {
  if (!form.title || !form.imageUrl || !form.shortDescription || !form.content) {
    alert('Please complete the title, image URL, short description, and content.')
    return
  }

  submitting.value = true
  try {
    await $fetch('/api/admin/blog', {
      method: 'POST',
      body: {
        ...form,
        tourId: form.tourId || undefined,
      },
    })
    return navigateTo('/admin/blog')
  } catch (err: any) {
    alert(err.data?.statusMessage || 'Failed to publish article.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="w-full max-w-[1400px] mx-auto text-white pb-32">
    <!-- Top Action Bar -->
    <div class="sticky top-0 z-30 bg-[#020b0a]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 -mx-8 mb-6">
      <div class="flex items-center gap-3 min-w-0">
        <NuxtLink 
          to="/admin/blog" 
          class="p-2 rounded-lg border border-white/10 text-white/50 hover:text-white hover:bg-white/5 transition-colors shrink-0"
        >
          <ArrowLeft :size="16" />
        </NuxtLink>
        <div class="min-w-0">
          <p class="text-[10px] tracking-widest uppercase text-white/30 font-mono">Blog Document</p>
          <h1 class="text-base sm:text-lg font-bold truncate text-white">
            {{ (activeLang === 'en' && form.titleEn) ? form.titleEn : (form.title || 'Untitled Article') }}
          </h1>
        </div>
      </div>

      <div class="flex items-center gap-2.5 shrink-0">
        <!-- Language Switcher (Inside Top Bar) -->
        <div class="flex items-center bg-[#121214] border border-white/10 rounded-xl p-1">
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

        <!-- Article Info toggle -->
        <button
          type="button"
          @click="showMetaSettings = !showMetaSettings"
          class="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs border border-white/10 hover:border-white/20 text-white/70 hover:text-white transition-colors"
        >
          <span>Article Info</span>
          <ChevronUp v-if="showMetaSettings" :size="14" />
          <ChevronDown v-else :size="14" />
        </button>

        <!-- Featured Toggle Button -->
        <button
          type="button"
          @click="form.isFeatured = !form.isFeatured"
          :class="[
            'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs border transition-colors cursor-pointer',
            form.isFeatured
              ? 'bg-amber-400/15 border-amber-400/40 text-amber-300 font-semibold'
              : 'border-white/10 bg-white/5 text-white/40 hover:text-white'
          ]"
          title="Feature this post on hero banner"
        >
          <span>★</span>
          <span>{{ form.isFeatured ? 'Featured' : 'Regular' }}</span>
        </button>

        <!-- Status Select -->
        <select 
          v-model="form.status" 
          class="bg-[#141416] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none cursor-pointer"
        >
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
        </select>

        <!-- Submit -->
        <button 
          @click="saveArticle" 
          :disabled="submitting"
          class="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-5 py-2 rounded-xl text-xs transition-colors shadow-lg shadow-emerald-500/10 disabled:opacity-50"
        >
          <Loader2 v-if="submitting" :size="14" class="animate-spin" />
          {{ submitting ? 'Saving…' : 'Save Document' }}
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

    <!-- Collapsible Metadata Box -->
    <Transition
      enter-active-class="transition-all duration-300 ease-out"
      leave-active-class="transition-all duration-200 ease-in"
      enter-from-class="opacity-0 -translate-y-2 max-h-0 overflow-hidden"
      enter-to-class="opacity-100 translate-y-0 max-h-[1000px]"
      leave-from-class="opacity-100 translate-y-0 max-h-[1000px]"
      leave-to-class="opacity-0 -translate-y-2 max-h-0 overflow-hidden"
    >
      <div v-if="showMetaSettings" class="bg-white/[0.02] border border-white/10 rounded-2xl p-6 mb-8 space-y-4">
        <!-- Title and Category -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="md:col-span-2">
            <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">
              {{ activeLang === 'ro' ? 'Title (RO) *' : 'Title (EN)' }}
            </label>
            <input 
              v-if="activeLang === 'ro'"
              v-model="form.title" 
              type="text" 
              required 
              placeholder="ex. Ecourile teilor din Copou"
              class="w-full bg-[#121214] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 transition-colors"
            />
            <input 
              v-else
              v-model="form.titleEn" 
              type="text" 
              placeholder="e.g. Echoes of the Copou Lindens (Optional)"
              class="w-full bg-[#121214] border border-emerald-400/30 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 transition-colors"
            />
          </div>

          <div>
            <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">Category *</label>
            <select 
              v-model="form.category" 
              class="w-full bg-[#121214] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 transition-colors"
            >
              <option v-for="cat in BLOG_CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>
        </div>

        <!-- Header Image Upload and Tour Link -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <BannerImageUploader
              v-model="form.imageUrl"
              :title="form.title"
              :category="form.category"
            />
          </div>

          <div>
            <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">Link to Tour (Optional)</label>
            <select 
              v-model="form.tourId" 
              class="w-full bg-[#121214] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 transition-colors"
            >
              <option value="">-- No Tour Linked --</option>
              <option v-for="t in availableTours" :key="t.id" :value="t.id">{{ t.title }}</option>
            </select>
          </div>
        </div>

        <!-- Short Excerpt and Pull Quote -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">
              {{ activeLang === 'ro' ? 'Short Excerpt (RO) *' : 'Short Excerpt (EN)' }}
            </label>
            <textarea 
              v-if="activeLang === 'ro'"
              v-model="form.shortDescription" 
              rows="2" 
              required 
              placeholder="Scurt rezumat afișat pe carduri..."
              class="w-full bg-[#121214] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 transition-colors resize-none"
            />
            <textarea 
              v-else
              v-model="form.shortDescriptionEn" 
              rows="2" 
              placeholder="Brief 1-2 sentence hook shown on English cards..."
              class="w-full bg-[#121214] border border-emerald-400/30 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 transition-colors resize-none"
            />
          </div>

          <div>
            <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">
              {{ activeLang === 'ro' ? 'Pull Quote (RO - Optional)' : 'Pull Quote (EN - Optional)' }}
            </label>
            <textarea 
              v-if="activeLang === 'ro'"
              v-model="form.quotes" 
              rows="2" 
              placeholder="Un citat memorabil din articol..."
              class="w-full bg-[#121214] border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 transition-colors resize-none"
            />
            <textarea 
              v-else
              v-model="form.quotesEn" 
              rows="2" 
              placeholder="A memorable statement from the piece..."
              class="w-full bg-[#121214] border border-emerald-400/30 rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-400 transition-colors resize-none"
            />
          </div>
        </div>
      </div>
    </Transition>

    <!-- Document Canvas -->
    <div class="flex justify-center">
      <div class="w-full max-w-[960px] min-h-[900px] bg-[#0d1413] border border-white/10 rounded-2xl shadow-2xl flex flex-col">
        <RichTextEditor v-if="activeLang === 'ro'" v-model="form.content" />
        <RichTextEditor v-else v-model="form.contentEn" />
      </div>
    </div>
  </div>
</template>