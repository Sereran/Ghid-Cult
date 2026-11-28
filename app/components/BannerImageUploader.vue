<script setup lang="ts">
import { ref, nextTick, onBeforeUnmount } from 'vue'
import Cropper from 'cropperjs'
import 'cropperjs/dist/cropper.css'
import { Upload, X, Loader2, Crop, RotateCw, ZoomIn, ZoomOut } from '@lucide/vue'

const props = defineProps<{
  modelValue: string
  title?: string
  category?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const imageRef = ref<HTMLImageElement | null>(null)
let cropperInstance: Cropper | null = null

const isModalOpen = ref(false)
const rawImageSrc = ref('')
const previewDataUrl = ref('')
const selectedFileName = ref('banner.jpg')
const uploading = ref(false)

const destroyCropper = () => {
  if (cropperInstance) {
    cropperInstance.destroy()
    cropperInstance = null
  }
}

// Open cropper modal locally and initialize Cropper.js directly on the <img>
const onFileSelected = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  selectedFileName.value = file.name.replace(/\.[^/.]+$/, '') + '.jpg'

  const reader = new FileReader()
  reader.onload = async (e) => {
    rawImageSrc.value = e.target?.result as string
    isModalOpen.value = true
    await nextTick()

    destroyCropper()
    if (imageRef.value) {
      cropperInstance = new Cropper(imageRef.value, {
        aspectRatio: 21 / 9,
        viewMode: 1,
        guides: true,
        center: true,
        highlight: true,
        background: false,
        autoCropArea: 0.95,
        responsive: true,
        ready() {
          updateLivePreview()
        },
        cropend() {
          updateLivePreview()
        },
      })
    }
  }
  reader.readAsDataURL(file)
  target.value = ''
}

// Refreshes the live banner preview whenever crop box moves
const updateLivePreview = () => {
  if (!cropperInstance) return
  const canvas = cropperInstance.getCroppedCanvas({
    width: 900,
    imageSmoothingQuality: 'medium',
  })
  if (canvas) {
    previewDataUrl.value = canvas.toDataURL('image/jpeg', 0.8)
  }
}

const zoom = (ratio: number) => {
  cropperInstance?.zoom(ratio)
  updateLivePreview()
}

const rotate = () => {
  cropperInstance?.rotate(90)
  updateLivePreview()
}

const closeModal = () => {
  destroyCropper()
  isModalOpen.value = false
  rawImageSrc.value = ''
  previewDataUrl.value = ''
}

// Export cropped canvas as optimized JPEG and upload to S3 bucket
const confirmAndUpload = () => {
  if (!cropperInstance) return
  uploading.value = true

  const canvas = cropperInstance.getCroppedCanvas({
    width: 1600,
    height: 686, // 21:9 wide hero banner resolution
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
  })

  if (!canvas) {
    uploading.value = false
    return
  }

  canvas.toBlob(
    async (blob: Blob | null) => {
      if (!blob) {
        uploading.value = false
        return
      }

      const formData = new FormData()
      formData.append('file', blob, selectedFileName.value)

      try {
        const res = await $fetch<{ success: boolean; url: string }>('/api/admin/upload', {
          method: 'POST',
          body: formData,
        })
        emit('update:modelValue', res.url)
        closeModal()
      } catch (err: any) {
        alert(err.data?.statusMessage || 'Failed to upload cropped image.')
      } finally {
        uploading.value = false
      }
    },
    'image/jpeg',
    0.88
  )
}

onBeforeUnmount(() => {
  destroyCropper()
})
</script>

<template>
  <div>
    <label class="block text-xs uppercase tracking-wider text-white/40 mb-1.5 font-semibold">
      Header Banner Image *
    </label>

    <input
      ref="fileInputRef"
      type="file"
      accept="image/*"
      class="hidden"
      @change="onFileSelected"
    />

    <!-- Upload Button + Manual URL Input -->
    <div class="flex items-center gap-2">
      <button
        type="button"
        @click="fileInputRef?.click()"
        class="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white whitespace-nowrap transition-colors"
      >
        <Upload :size="14" class="text-emerald-400" />
        Select & Crop Image
      </button>

      <span class="text-xs text-white/30 font-mono">or URL:</span>

      <input
        :value="modelValue"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        type="text"
        required
        placeholder="/api/images/... or https://..."
        class="flex-1 min-w-0 bg-[#121214] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400 transition-colors font-mono"
      />
    </div>

    <!-- Article Banner Preview -->
    <div
      v-if="modelValue"
      class="mt-3 relative h-36 w-full rounded-xl overflow-hidden border border-white/15 bg-[#030f0e] group"
    >
      <img :src="modelValue" alt="Banner Preview" class="w-full h-full object-cover opacity-60" />
      <div class="absolute inset-0 bg-gradient-to-t from-[#030f0e] via-[#030f0e]/30 to-black/40" />

      <span
        v-if="category"
        class="absolute top-3 right-3 text-[9px] font-semibold tracking-widest uppercase border border-white/30 backdrop-blur-md bg-black/40 text-white px-2.5 py-1 rounded font-mono"
      >
        {{ category }}
      </span>

      <div class="absolute bottom-3 left-4 right-12">
        <p class="text-[9px] font-mono uppercase tracking-widest text-emerald-400 mb-0.5">
          Live Banner Preview
        </p>
        <p class="text-sm font-bold text-white truncate">
          {{ title || 'Untitled Article' }}
        </p>
      </div>

      <button
        type="button"
        @click="emit('update:modelValue', '')"
        class="absolute top-3 left-3 p-1.5 rounded-full bg-black/70 hover:bg-rose-500 text-white transition-colors"
        title="Remove banner image"
      >
        <X :size="12" />
      </button>
    </div>

    <!-- Pre-Upload Crop & Article Preview Modal -->
    <Teleport to="body">
      <div
        v-if="isModalOpen"
        class="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
      >
        <div class="bg-[#0b1211] border border-white/15 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
          <!-- Modal Header -->
          <div class="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <Crop :size="16" class="text-emerald-400" />
              <h3 class="text-sm font-bold text-white">Crop & Preview Article Banner (21:9)</h3>
            </div>
            <button
              type="button"
              @click="closeModal"
              class="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X :size="16" />
            </button>
          </div>

          <!-- Cropper and Live Hero Preview -->
          <div class="p-6 overflow-y-auto space-y-6">
            <!-- Interactive Cropper Box -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="text-[11px] font-mono uppercase tracking-wider text-white/50">
                  1. Frame the Banner Area
                </span>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="zoom(0.1)"
                    class="p-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white"
                    title="Zoom In"
                  >
                    <ZoomIn :size="14" />
                  </button>
                  <button
                    type="button"
                    @click="zoom(-0.1)"
                    class="p-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white"
                    title="Zoom Out"
                  >
                    <ZoomOut :size="14" />
                  </button>
                  <button
                    type="button"
                    @click="rotate"
                    class="p-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white"
                    title="Rotate 90°"
                  >
                    <RotateCw :size="14" />
                  </button>
                </div>
              </div>

              <div class="h-[300px] w-full rounded-xl overflow-hidden border border-white/15 bg-black">
                <img
                  ref="imageRef"
                  :src="rawImageSrc"
                  alt="Crop source"
                  class="block max-w-full max-h-[300px]"
                />
              </div>
            </div>

            <!-- Live Article Hero Simulation -->
            <div>
              <span class="block text-[11px] font-mono uppercase tracking-wider text-emerald-400 mb-2">
                2. How It Will Look on the Live Article Page
              </span>

              <div class="relative h-[220px] sm:h-[260px] w-full rounded-xl overflow-hidden border border-white/15 bg-[#030f0e]">
                <img
                  v-if="previewDataUrl"
                  :src="previewDataUrl"
                  alt="Live Article Hero Simulation"
                  class="w-full h-full object-cover opacity-60"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-[#030f0e] via-[#030f0e]/30 to-black/40" />

                <!-- Simulated Category Badge -->
                <div class="absolute top-4 right-4">
                  <span class="text-[9px] font-semibold tracking-widest uppercase border border-white/30 backdrop-blur-md bg-black/40 text-white px-3 py-1 rounded-md font-mono">
                    {{ category || 'Symbolic Iași' }}
                  </span>
                </div>

                <!-- Simulated Title Placement -->
                <div class="absolute bottom-5 left-6 right-6">
                  <p class="text-[10px] font-mono text-slate-400 mb-1.5">
                    28 Nov 2026 • 5 min read
                  </p>
                  <h4 class="text-xl sm:text-2xl font-extrabold text-white leading-tight line-clamp-2">
                    {{ title || 'Your Article Title Appears Here' }}
                  </h4>
                </div>
              </div>
            </div>
          </div>

          <!-- Modal Footer -->
          <div class="px-6 py-4 border-t border-white/10 bg-black/30 flex items-center justify-end gap-3">
            <button
              type="button"
              @click="closeModal"
              :disabled="uploading"
              class="px-4 py-2 rounded-xl border border-white/10 text-xs text-white/70 hover:text-white hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              @click="confirmAndUpload"
              :disabled="uploading"
              class="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-5 py-2 rounded-xl text-xs transition-colors disabled:opacity-50"
            >
              <Loader2 v-if="uploading" :size="14" class="animate-spin" />
              {{ uploading ? 'Uploading to Bucket…' : 'Crop & Upload to Bucket' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>