
import { useEffect, useRef, useState } from 'react'

import {
  Menu,
  X,
  LayoutDashboard,
  Video,
  Image,
  Mic,
  FolderOpen,
  Sparkles,
  Settings,
  Bell,
  Plus,
  Upload,
  Play,
  WandSparkles,
  ChevronDown,
  Zap,
  Scissors,
  CheckCircle2,
  AlertCircle,
  Loader2,

} 

from 'lucide-react'

type VideoRecord = UploadedVideo & {
  created_at: string
}

type ClipRecord = {
  id: string
  video_id: string
  filename: string
  start_seconds: number
  end_seconds: number
  duration_seconds: number
  size_bytes: number
  status: string
}
type EditorCaptionWord = {
  start: number
  end: number
  text: string
}

type EditorCaption = {
  start: number
  end: number
  text: string
  words: EditorCaptionWord[]
}

type EditorTextOverlay = {
  id: string
  text: string
  start: number
  end: number
  font_size: number
  color: string
  position: 'top' | 'center' | 'bottom'
}

type TrackedVideo = {
  video_id: string
  filename: string
  width: number
  height: number
  resolution: string
  size_bytes: number
  detected_frames: number
  total_frames: number
  stream_url: string
  download_url: string
  processing_time_seconds: number
}

type ReframedVideo = {
  video_id: string
  filename: string
  width: number
  height: number
  resolution: string
  size_bytes: number
  stream_url: string
  download_url: string
}
type VoiceoverRecord = {
  audio_id: string
  filename: string
  voice: string
  speed: number
  size_bytes: number
  preview_url: string
  download_url: string
}
type TextToVideoJob = {
  job_id: string
  prompt: string
  status: 'queued' | 'processing' | 'completed' | 'failed'
  stage: string
  progress: number
  provider: string
  output_filename: string | null
  error: string | null
  video_id?: string
  size_bytes?: number
  duration_seconds?: number
}

type TextToVideoCreateResponse = {
  success: boolean
  message: string
  job: {
    job_id: string
    status: 'queued' | 'processing'
    progress: number
    provider: string
    status_url: string
    download_url: string
  }
}

type TextToVideoResponse = {
  success: boolean
  job: TextToVideoJob
}

type ImageStudioJob = {
  job_id: string
  prompt: string
  style: string
  aspect_ratio: string
  status: 'queued' | 'processing' | 'completed' | 'failed'
  stage: string
  progress: number
  provider: string
  output_filename: string | null
  error: string | null
  width?: number
  height?: number
  size_bytes?: number
}

type ImageStudioResponse = {
  success: boolean
  job: ImageStudioJob
}

type ImageStudioCreateResponse = {
  success: boolean
  message: string
  job: {
    job_id: string
    status: 'queued' | 'processing'
    progress: number
    provider: string
    status_url: string
    preview_url: string
    download_url: string
  }
}

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'AI Video Clipper', icon: Scissors },
  { label: 'Video Editor', icon: Video },
  { label: 'Photo Editor', icon: Image },
  { label: 'Collage Maker', icon: LayoutDashboard },
  { label: 'AI AutoCut', icon: WandSparkles },
  { label: 'Text-to-Video', icon: Video },
  { label: 'AI Voiceover', icon: Mic },
  { label: 'AI Image Studio', icon: Image },
  { label: 'AI Assistant', icon: Sparkles },
  { label: 'My Projects', icon: FolderOpen },
]


type UploadedVideo = {
  id: string
  original_filename: string
  saved_filename: string
  size_bytes: number
  status: string
  duration_seconds: number | null
  width: number | null
  height: number | null
  resolution: string | null
  frame_rate: string | null
  video_codec: string | null
  audio_codec: string | null
  format: string | null
}

const SLIDESHOW_STICKER_OPTIONS = [
  { type: 'arrow_right', label: 'Right Arrow', emoji: '➡️' },
  { type: 'arrow_up', label: 'Up Arrow', emoji: '⬆️' },
  { type: 'arrow_down', label: 'Down Arrow', emoji: '⬇️' },
  { type: 'like', label: 'Like', emoji: '❤️' },
  { type: 'thumbs_up', label: 'Thumbs Up', emoji: '👍' },
  { type: 'follow', label: 'Follow', emoji: '💜' },
  { type: 'subscribe', label: 'Subscribe', emoji: '🔔' },
  { type: 'comment', label: 'Comment', emoji: '💬' },
  { type: 'share', label: 'Share', emoji: '↗️' },
  { type: 'fire', label: 'Fire', emoji: '🔥' },
  { type: 'tap_here', label: 'Tap Here', emoji: '👆' },
  { type: 'shop_now', label: 'Shop Now', emoji: '🛒' },
  { type: 'link_below', label: 'Link Below', emoji: '👇' },
  { type: 'love', label: 'Love', emoji: '😍' },
  { type: 'wow', label: 'Wow', emoji: '😮' },
  { type: 'trending', label: 'Trending', emoji: '🚀' },
  { type: 'clap', label: 'Clap', emoji: '👏' },
  { type: 'laugh', label: 'Laugh', emoji: '😂' },
  { type: 'get_yours', label: 'Get Yours', emoji: '🎁' },
  { type: 'featured', label: 'Featured', emoji: '⭐' },
  { type: 'celebrate', label: 'Celebrate', emoji: '🎉' },
  { type: 'sparkles', label: 'Sparkles', emoji: '✨' },
  { type: 'hundred', label: '100%', emoji: '💯' },
]

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [voiceoverText, setVoiceoverText] = useState('')
  const [voiceoverVoice, setVoiceoverVoice] = useState('lessac')
  const [voiceoverSpeed, setVoiceoverSpeed] = useState(0)
  const [generatingVoiceover, setGeneratingVoiceover] = useState(false)
  const [voiceoverError, setVoiceoverError] = useState('')
  const [generatedVoiceover, setGeneratedVoiceover] = useState<VoiceoverRecord | null>(null)
  const [textToVideoPrompt, setTextToVideoPrompt] = useState('')
const [generatingTextToVideo, setGeneratingTextToVideo] = useState(false)
const [textToVideoError, setTextToVideoError] = useState('')
const [textToVideoJob, setTextToVideoJob] = useState<TextToVideoJob | null>(null)
  const [imagePrompt, setImagePrompt] = useState('')
const [imageStyle, setImageStyle] = useState('realistic')
const [imageAspectRatio, setImageAspectRatio] = useState('1:1')
const [generatingImage, setGeneratingImage] = useState(false)
const [imageStudioError, setImageStudioError] = useState('')
const [imageStudioJob, setImageStudioJob] = useState<ImageStudioJob | null>(null)
const [photoFile, setPhotoFile] = useState<File | null>(null)
const [photoPreview, setPhotoPreview] = useState('')
const [backgroundRemovedPhoto, setBackgroundRemovedPhoto] = useState('')
const [backgroundRemovalLoading, setBackgroundRemovalLoading] = useState(false)
const [backgroundRemovalError, setBackgroundRemovalError] = useState('')
const photoInputRef = useRef<HTMLInputElement>(null)
const [photoDimensions, setPhotoDimensions] = useState<{
  width: number
  height: number
} | null>(null)
const [cropX, setCropX] = useState(0)
const [cropY, setCropY] = useState(0)
const [cropWidth, setCropWidth] = useState(0)
const [cropHeight, setCropHeight] = useState(0)
const [croppedPhoto, setCroppedPhoto] = useState('')
const [resizeWidth, setResizeWidth] = useState(1280)
const [resizeHeight, setResizeHeight] = useState(720)
const [maintainAspectRatio, setMaintainAspectRatio] = useState(true)
const [resizedPhoto, setResizedPhoto] = useState('')
const [brightness, setBrightness] = useState(100)
const [contrast, setContrast] = useState(100)
const [saturation, setSaturation] = useState(100)
const [enhancedPhoto, setEnhancedPhoto] = useState('')
const [photoRotation, setPhotoRotation] = useState(0)
const [flipHorizontal, setFlipHorizontal] = useState(false)
const [flipVertical, setFlipVertical] = useState(false)
const [transformedPhoto, setTransformedPhoto] = useState('')
const [photoFilter, setPhotoFilter] = useState('none')
const [filteredPhoto, setFilteredPhoto] = useState('')
const [photoHistory, setPhotoHistory] = useState<string[]>([])
const [photoHistoryIndex, setPhotoHistoryIndex] = useState(-1)
const [photoComparePosition, setPhotoComparePosition] = useState(50)

// Collage Maker
const [collageFiles, setCollageFiles] = useState<File[]>([])
const [collagePreviews, setCollagePreviews] = useState<string[]>([])
const [collageLayout, setCollageLayout] = useState('grid')
const [collageSpacing, setCollageSpacing] = useState(12)
const [collageBackground, setCollageBackground] = useState('#ffffff')
const [collageOutput, setCollageOutput] = useState('')
// Photo-to-Video Creator
const [slideshowFiles, setSlideshowFiles] = useState<File[]>([])
const [slideshowPreviews, setSlideshowPreviews] = useState<string[]>([])
const [slideshowDuration, setSlideshowDuration] = useState(3)
const [slideshowMusic, setSlideshowMusic] = useState<File | null>(null)
const [slideshowMusicVolume, setSlideshowMusicVolume] = useState(50)
const [generatingSlideshow, setGeneratingSlideshow] = useState(false)
const [slideshowError, setSlideshowError] = useState('')
const [slideshowOutput, setSlideshowOutput] = useState('')
// Slideshow Text and Social Stickers
const [slideshowCustomText, setSlideshowCustomText] = useState('')
const [slideshowTextColor, setSlideshowTextColor] = useState('#ffffff')
const [slideshowTextSize, setSlideshowTextSize] = useState(36)
const [slideshowTextPosition, setSlideshowTextPosition] = useState('bottom')
type SlideshowSticker = {
  id: string
  type: string
  x: number
  y: number
}

const [slideshowStickers, setSlideshowStickers] = useState<SlideshowSticker[]>([])
const [draggingStickerId, setDraggingStickerId] = useState<string | null>(null)
const slideshowPreviewRef = useRef<HTMLDivElement>(null)
const slideshowInputRef = useRef<HTMLInputElement>(null)
const slideshowMusicInputRef = useRef<HTMLInputElement>(null)
const collageInputRef = useRef<HTMLInputElement>(null)
  const [aiTask, setAiTask] = useState('content_ideas')
  const [aiUserInput, setAiUserInput] = useState('')
  const [aiPlatform, setAiPlatform] = useState('Instagram')
  const [aiTone, setAiTone] = useState('professional')
  const [generatingAI, setGeneratingAI] = useState(false)
  const [aiAssistantError, setAiAssistantError] = useState('')
  const [aiGeneratedContent, setAiGeneratedContent] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadedVideo, setUploadedVideo] = useState<UploadedVideo | null>(null)
  const [error, setError] = useState('')
  const [videos, setVideos] = useState<VideoRecord[]>([])
const [loadingVideos, setLoadingVideos] = useState(true)
const [deletingVideoId, setDeletingVideoId] = useState<string | null>(null)
const [deleteError, setDeleteError] = useState('')
const [selectedVideo, setSelectedVideo] = useState<VideoRecord | null>(null)
const [clipStart, setClipStart] = useState(0)
const [editorVideo, setEditorVideo] = useState<VideoRecord | null>(null)
const [editorStart, setEditorStart] = useState(0)
const [editorEnd, setEditorEnd] = useState(0)
const [editorPlayhead, setEditorPlayhead] = useState(0)
const [editorCutStart, setEditorCutStart] = useState<number | null>(null)
const [editorCutEnd, setEditorCutEnd] = useState<number | null>(null)
const [editorThumbnails, setEditorThumbnails] = useState<string[]>([])
const [editorWaveform, setEditorWaveform] = useState<number[]>([])
const [waveformLoading, setWaveformLoading] = useState(false)

const [timelineDrag, setTimelineDrag] = useState<
  'start' | 'end' | 'playhead' | null
>(null)
const editorVideoRef = useRef<HTMLVideoElement>(null)
useEffect(() => {
  if (!editorVideo) {
    setEditorThumbnails([])
    return
  }

  let cancelled = false
  const video = document.createElement('video')
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  setEditorThumbnails([])

  video.muted = true
  video.preload = 'auto'
  video.crossOrigin = 'anonymous'
  video.src = `${API_URL}/api/videos/${editorVideo.id}/stream`

  video.onloadedmetadata = async () => {
    if (!context || !video.duration || !Number.isFinite(video.duration)) {
      return
    }

    canvas.width = 160
    canvas.height = 90

    const thumbnails: string[] = []
    const count = 8

    try {
      for (let i = 0; i < count; i++) {
        if (cancelled) return

        const time = Math.min(
          video.duration - 0.05,
          (video.duration * (i + 0.5)) / count
        )

        await new Promise<void>((resolve, reject) => {
          video.onseeked = () => resolve()
          video.onerror = () => reject(new Error('Video frame seek failed'))
          video.currentTime = Math.max(0, time)
        })

        if (cancelled) return

        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        thumbnails.push(canvas.toDataURL('image/jpeg', 0.65))
      }

      if (!cancelled) {
        setEditorThumbnails(thumbnails)
      }
    } catch (error) {
      console.error('Timeline thumbnail generation failed:', error)
    }
  }

video.onerror = () => {
  console.error('Unable to load video for timeline thumbnails')
}

  return () => {
    cancelled = true
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
}, [editorVideo?.id])


useEffect(() => {
  if (!editorVideo) {
    setEditorWaveform([])
    setWaveformLoading(false)
    return
  }

  let cancelled = false
  const controller = new AbortController()

  const generateWaveform = async () => {
    setEditorWaveform([])
    setWaveformLoading(true)

    try {
      const response = await fetch(
        `${API_URL}/api/videos/${editorVideo.id}/audio`,
        { signal: controller.signal }
      )

      if (!response.ok) {
        throw new Error('Unable to load audio')
      }

      const audioBlob = await response.blob()
      const audioContext = new AudioContext()

      try {
        const audioData = await audioContext.decodeAudioData(
          await audioBlob.arrayBuffer()
        )

        const channel = audioData.getChannelData(0)
        const barCount = 120
        const samplesPerBar = Math.floor(channel.length / barCount)
        const peaks: number[] = []

        for (let i = 0; i < barCount; i++) {
          const start = i * samplesPerBar
          const end = Math.min(start + samplesPerBar, channel.length)
          let peak = 0

          for (let j = start; j < end; j++) {
            peak = Math.max(peak, Math.abs(channel[j]))
          }

          peaks.push(peak)
        }

        if (!cancelled) {
          setEditorWaveform(peaks)
        }
      } finally {
        await audioContext.close()
      }
    } catch (error) {
      if (!cancelled) {
        console.error('Audio waveform generation failed:', error)
      }
    } finally {
      if (!cancelled) {
        setWaveformLoading(false)
      }
    }
  }

  generateWaveform()

  return () => {
    cancelled = true
    controller.abort()
  }
}, [editorVideo?.id])


const [editorGenerating, setEditorGenerating] = useState(false)
const [editorError, setEditorError] = useState('')
const [editorExport, setEditorExport] = useState<ClipRecord | null>(null)

const [editorCaptions, setEditorCaptions] = useState<EditorCaption[]>([])
const [editorCaptionsLoading, setEditorCaptionsLoading] = useState(false)
const [editorCaptionError, setEditorCaptionError] = useState('')
const [editorCaptionFontSize, setEditorCaptionFontSize] = useState(28)
const [editorCaptionColor, setEditorCaptionColor] = useState('#ffffff')

const [editorTextOverlays, setEditorTextOverlays] = useState<EditorTextOverlay[]>([])
const [newOverlayText, setNewOverlayText] = useState('')
const [newOverlayStart, setNewOverlayStart] = useState(0)
const [newOverlayEnd, setNewOverlayEnd] = useState(5)
const [newOverlayFontSize, setNewOverlayFontSize] = useState(36)
const [newOverlayColor, setNewOverlayColor] = useState('#ffffff')
const [newOverlayPosition, setNewOverlayPosition] = useState<'top' | 'center' | 'bottom'>('bottom')

const [clipEnd, setClipEnd] = useState(0)
const [generatingClip, setGeneratingClip] = useState(false)
const [generatedClip, setGeneratedClip] = useState<ClipRecord | null>(null)
const [clipError, setClipError] = useState('')
const [generatingSrt, setGeneratingSrt] = useState(false)
const [captionError, setCaptionError] = useState('')
const [generatingReframe, setGeneratingReframe] = useState(false)
const [reframedVideo, setReframedVideo] = useState<ReframedVideo | null>(null)
const [reframeError, setReframeError] = useState('')
const [trackingSubject, setTrackingSubject] = useState(false)
const [trackedVideo, setTrackedVideo] = useState<TrackedVideo | null>(null)
const [subjectTrackingError, setSubjectTrackingError] = useState('')
// AI AutoCut
const [autocutVideoId, setAutocutVideoId] = useState('')
const [autocutDuration, setAutocutDuration] = useState(15)
const [autocutCandidates, setAutocutCandidates] = useState<any[]>([])
const [autocutLoading, setAutocutLoading] = useState(false)
const [autocutError, setAutocutError] = useState('')
const [autocutSelected, setAutocutSelected] = useState<number[]>([])
const [autocutExporting, setAutocutExporting] = useState(false)
const [autocutExportedClips, setAutocutExportedClips] = useState<any[]>([])

const loadVideos = async () => {
  try {
    const response = await fetch(`${API_URL}/api/videos`)

    if (!response.ok) {
      throw new Error('Unable to load videos.')
    }

    const result = await response.json()
    setVideos(result.videos)
  } catch (err) {
    console.error('Video loading error:', err)
  } finally {
    setLoadingVideos(false)
  }
}


const handleDeleteVideo = async (video: VideoRecord) => {
  const confirmed = window.confirm(
    `Delete "${video.original_filename}" and all its generated clips? This cannot be undone.`
  )

  if (!confirmed) return

  setDeletingVideoId(video.id)
  setDeleteError('')

  try {
    const response = await fetch(
      `${API_URL}/api/videos/${video.id}`,
      { method: 'DELETE' }
    )

    const result = await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(
        result?.detail || 'Unable to delete project.'
      )
    }

    setVideos((current) =>
      current.filter((item) => item.id !== video.id)
    )

    if (selectedVideo?.id === video.id) {
      setSelectedVideo(null)
    }

    if (editorVideo?.id === video.id) {
      setEditorVideo(null)
      setEditorExport(null)
    }
  } catch (err) {
    setDeleteError(
      err instanceof Error
        ? err.message
        : 'Unable to delete project.'
    )
  } finally {
    setDeletingVideoId(null)
  }
}

const handleGenerateVoiceover = async () => {
  if (!voiceoverText.trim()) {
    setVoiceoverError('Please enter a script for your voiceover.')
    return
  }

  setGeneratingVoiceover(true)
  setVoiceoverError('')
  setGeneratedVoiceover(null)

  try {
    const response = await fetch(`${API_URL}/api/voiceover/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: voiceoverText,
        voice: voiceoverVoice,
        speed: voiceoverSpeed,
      }),
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        typeof result.detail === 'string'
          ? result.detail
          : 'Unable to generate voiceover.',
      )
    }

    setGeneratedVoiceover(result.audio)
  } catch (err) {
    setVoiceoverError(
      err instanceof Error
        ? err.message
        : 'Unable to connect to the backend.',
    )
  } finally {
    setGeneratingVoiceover(false)
  }
}

const handleGenerateTextToVideo = async () => {
  if (!textToVideoPrompt.trim()) {
    setTextToVideoError('Please enter a video prompt.')
    return
  }

  setGeneratingTextToVideo(true)
  setTextToVideoError('')
  setTextToVideoJob(null)

  try {
    const response = await fetch(`${API_URL}/api/text-to-video/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: textToVideoPrompt,
      }),
    })

    const result: TextToVideoCreateResponse = await response.json()

    if (!response.ok || !result.success) {
      throw new Error('Unable to start video generation.')
    }

    const jobId = result.job.job_id

    for (let attempt = 0; attempt < 60; attempt++) {
      const statusResponse = await fetch(
        `${API_URL}/api/text-to-video/${jobId}`,
      )

      const statusResult: TextToVideoResponse = await statusResponse.json()

      if (!statusResponse.ok || !statusResult.success) {
        throw new Error('Unable to check video generation status.')
      }

      setTextToVideoJob(statusResult.job)

      if (statusResult.job.status === 'completed') {
        break
      }

      if (statusResult.job.status === 'failed') {
        throw new Error(
          statusResult.job.error || 'Video generation failed.',
        )
      }

      await new Promise((resolve) => setTimeout(resolve, 1500))
    }

    const finalResponse = await fetch(
      `${API_URL}/api/text-to-video/${jobId}`,
    )
    const finalResult: TextToVideoResponse = await finalResponse.json()

    if (finalResult.job.status !== 'completed') {
      throw new Error('Video generation timed out. Please try again.')
    }

    setTextToVideoJob(finalResult.job)
  } catch (err) {
    setTextToVideoError(
      err instanceof Error
        ? err.message
        : 'Unable to connect to the backend.',
    )
  } finally {
    setGeneratingTextToVideo(false)
  }
}
const handleGenerateImage = async () => {
  if (!imagePrompt.trim()) {
    setImageStudioError('Please enter an image prompt.')
    return
  }

  setGeneratingImage(true)
  setImageStudioError('')
  setImageStudioJob(null)

  try {
    const response = await fetch(`${API_URL}/api/image-studio/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: imagePrompt,
        style: imageStyle,
        aspect_ratio: imageAspectRatio,
      }),
    })

    const result: ImageStudioCreateResponse = await response.json()

    if (!response.ok || !result.success) {
      throw new Error('Unable to start image generation.')
    }

    const jobId = result.job.job_id

    for (let attempt = 0; attempt < 30; attempt++) {
      const statusResponse = await fetch(
        `${API_URL}/api/image-studio/${jobId}`,
      )

      const statusResult: ImageStudioResponse = await statusResponse.json()

      if (!statusResponse.ok || !statusResult.success) {
        throw new Error('Unable to check image generation status.')
      }

      setImageStudioJob(statusResult.job)

      if (statusResult.job.status === 'completed') break

      if (statusResult.job.status === 'failed') {
        throw new Error(
          statusResult.job.error || 'Image generation failed.',
        )
      }

      await new Promise((resolve) => setTimeout(resolve, 1000))
    }

    const finalResponse = await fetch(
      `${API_URL}/api/image-studio/${jobId}`,
    )
    const finalResult: ImageStudioResponse = await finalResponse.json()

    if (!finalResponse.ok || !finalResult.success) {
      throw new Error('Unable to retrieve image generation result.')
    }

    if (finalResult.job.status !== 'completed') {
      throw new Error(
        finalResult.job.error || 'Image generation timed out. Please try again.',
      )
    }

    setImageStudioJob(finalResult.job)
  } catch (err) {
    setImageStudioError(
      err instanceof Error
        ? err.message
        : 'Unable to connect to the backend.',
    )
  } finally {
    setGeneratingImage(false)
  }
}
const handleGenerateAIContent = async () => {
  if (!aiUserInput.trim()) {
    setAiAssistantError('Please enter a topic or content request.')
    return
  }

  setGeneratingAI(true)
  setAiAssistantError('')
  setAiGeneratedContent('')

  try {
    const response = await fetch(`${API_URL}/api/ai-assistant/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        task: aiTask,
        user_input: aiUserInput,
        platform: aiPlatform,
        tone: aiTone,
      }),
    })

    const result = await response.json()

    if (!response.ok || !result.success) {
      throw new Error(result.detail || 'Unable to generate AI content.')
    }

    setAiGeneratedContent(result.result.content)
  } catch (err) {
    setAiAssistantError(
      err instanceof Error
        ? err.message
        : 'Unable to connect to the AI Assistant.',
    )
  } finally {
    setGeneratingAI(false)
  }
}

const handleGenerateReframe = async () => {
  if (!selectedVideo) return

  setGeneratingReframe(true)
  setReframeError('')
  setReframedVideo(null)

  try {
    const response = await fetch(
      `${API_URL}/api/reframe/create/${selectedVideo.id}`,
      {
        method: 'POST',
      },
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        typeof result.detail === 'string'
          ? result.detail
          : 'Unable to create vertical video.',
      )
    }

    setReframedVideo(result.video)
  } catch (err) {
    setReframeError(
      err instanceof Error
        ? err.message
        : 'Unable to connect to the backend.',
    )
  } finally {
    setGeneratingReframe(false)
  }
}
const handleTrackSubject = async () => {
  if (!selectedVideo) return

  setTrackingSubject(true)
  setSubjectTrackingError('')
  setTrackedVideo(null)

  try {
    const response = await fetch(
      `${API_URL}/api/reframe/track/${selectedVideo.id}`,
      {
        method: 'POST',
      },
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        result.detail || 'Unable to track the subject.',
      )
    }

    setTrackedVideo(result.video)
  } catch (err) {
    setSubjectTrackingError(
      err instanceof Error
        ? err.message
        : 'Unable to connect to the backend.',
    )
  } finally {
    setTrackingSubject(false)
  }
}

useEffect(() => {
  loadVideos()
}, [])
const handleGenerateClip = async () => {
  if (!selectedVideo) return

  setGeneratingClip(true)
  setClipError('')
  setGeneratedClip(null)

  try {
    const response = await fetch(`${API_URL}/api/clips/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        video_id: selectedVideo.id,
        start_seconds: clipStart,
        end_seconds: clipEnd,
      }),
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        typeof result.detail === 'string'
          ? result.detail
          : 'Unable to generate video clip.',
      )
    }

    setGeneratedClip(result.clip)
  } catch (err) {
    setClipError(
      err instanceof Error
        ? err.message
        : 'Unable to connect to the backend.',
    )
  } finally {
    setGeneratingClip(false)
  }
}
const handleEditorExport = async () => {
  if (!editorVideo) return

  setEditorGenerating(true)
  setEditorError('')
  setEditorExport(null)

  try {
    const response = await fetch(`${API_URL}/api/clips/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      
body: JSON.stringify({
  video_id: editorVideo.id,
  start_seconds: editorStart,
  end_seconds: editorEnd,
  ...(editorCutStart !== null && editorCutEnd !== null
    ? {
        remove_start_seconds: editorCutStart,
        remove_end_seconds: editorCutEnd,
      }
    : {}),
    ...(editorCaptions.length > 0
    ? {
        captions: editorCaptions,
        caption_font_size: editorCaptionFontSize,
        caption_color: editorCaptionColor,
      }
    : {}),

      ...(editorTextOverlays.length > 0
    ? {
        text_overlays: editorTextOverlays.map(
          ({ id, ...overlay }) => overlay
        ),
      }
    : {}),
  ...(editorTextOverlays.length > 0
    ? {
        text_overlays: editorTextOverlays.map(
          ({ id, ...overlay }) => overlay
        ),
      }
    : {}),
}),
})

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        typeof result.detail === 'string'
          ? result.detail
          : 'Unable to export edited video.',
      )
    }

    setEditorExport(result.clip)
  } catch (err) {
    setEditorError(
      err instanceof Error
        ? err.message
        : 'Unable to connect to the backend.',
    )
  } finally {
    setEditorGenerating(false)
  }
}



const handleEditorGenerateCaptions = async () => {
  if (!editorVideo) return

  setEditorCaptionsLoading(true)
  setEditorCaptionError('')
  setEditorCaptions([])

  try {
    const response = await fetch(
      `${API_URL}/api/captions/generate/${editorVideo.id}`,
      {
        method: 'POST',
      },
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        typeof result.detail === 'string'
          ? result.detail
          : 'Unable to generate captions.',
      )
    }

    if (!Array.isArray(result.captions)) {
      throw new Error('Invalid caption response from backend.')
    }

    setEditorCaptions(result.captions)
  } catch (err) {
    setEditorCaptionError(
      err instanceof Error
        ? err.message
        : 'Unable to connect to the backend.',
    )
  } finally {
    setEditorCaptionsLoading(false)
  }
}

const handleDownloadSrt = async () => {
  if (!selectedVideo) return

  setGeneratingSrt(true)
  setCaptionError('')

  try {
    const response = await fetch(
      `${API_URL}/api/captions/download-srt/${selectedVideo.id}`,
      {
        method: 'POST',
      },
    )

    if (!response.ok) {
      const result = await response.json()
      throw new Error(
        typeof result.detail === 'string'
          ? result.detail
          : 'Unable to generate subtitles.',
      )
    }

    const blob = await response.blob()
    const downloadUrl = window.URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = `${selectedVideo.original_filename.replace(/\.[^/.]+$/, '')}.srt`

    document.body.appendChild(link)
    link.click()
    link.remove()

    window.URL.revokeObjectURL(downloadUrl)
  } catch (err) {
    setCaptionError(
      err instanceof Error
        ? err.message
        : 'Unable to download subtitles.',
    )
  } finally {
    setGeneratingSrt(false)
  }
}

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) return

    setError('')
    setUploadedVideo(null)

    const extension = file.name.split('.').pop()?.toLowerCase()

    if (!['mp4', 'mov'].includes(extension || '')) {
      setError('Please select an MP4 or MOV video.')
      event.target.value = ''
      return
    }

    if (file.size > 500 * 1024 * 1024) {
      setError('Video size must not exceed 500 MB.')
      event.target.value = ''
      return
    }

    const formData = new FormData()
    formData.append('file', file)

    try {
      setUploading(true)

      const response = await fetch(`${API_URL}/api/videos/upload`, {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof result.detail === 'string'
            ? result.detail
            : 'Video upload failed. Please try again.',
        )
      }

      setUploadedVideo(result.video)
      await loadVideos()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the backend.',
      )
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

// Handle multiple photos for slideshow creation
const handleSlideshowPhotos = (
  event: React.ChangeEvent<HTMLInputElement>,
) => {
  const files = Array.from(event.target.files || [])

  if (!files.length) return

  setSlideshowError('')

  const validFiles = files.filter((file) => {
    const extension = file.name.split('.').pop()?.toLowerCase()

    return (
      ['jpg', 'jpeg', 'png', 'webp'].includes(extension || '') &&
      file.size <= 20 * 1024 * 1024
    )
  })

  if (validFiles.length !== files.length) {
    setSlideshowError(
      'Only JPG, JPEG, PNG and WebP photos up to 20 MB each are supported.',
    )
  }

  const remaining = Math.max(0, 20 - slideshowFiles.length)
  const selectedFiles = validFiles.slice(0, remaining)

  if (selectedFiles.length !== validFiles.length) {
    setSlideshowError('You can select a maximum of 20 photos.')
  }

  if (!selectedFiles.length) {
    event.target.value = ''
    return
  }

  const previews = selectedFiles.map((file) =>
    URL.createObjectURL(file),
  )

  setSlideshowFiles((previous) => [...previous, ...selectedFiles])
  setSlideshowPreviews((previous) => [...previous, ...previews])

  event.target.value = ''
}

const removeSlideshowPhoto = (index: number) => {
  setSlideshowPreviews((previous) => {
    URL.revokeObjectURL(previous[index])
    return previous.filter((_, i) => i !== index)
  })

  setSlideshowFiles((previous) =>
    previous.filter((_, i) => i !== index),
  )
}

const handleGenerateSlideshow = async () => {
  if (!slideshowFiles.length) {
    setSlideshowError('Please select at least one photo.')
    return
  }

  setGeneratingSlideshow(true)
  setSlideshowError('')
  setSlideshowOutput('')

  try {
    const formData = new FormData()

    slideshowFiles.forEach((photo) => {
      formData.append('photos', photo)
    })

    formData.append('duration', String(slideshowDuration))
    formData.append('music_volume', String(slideshowMusicVolume))
    formData.append('custom_text', slideshowCustomText)
formData.append('text_color', slideshowTextColor)
formData.append('text_size', String(slideshowTextSize))
formData.append('text_position', slideshowTextPosition)
formData.append('stickers_json', JSON.stringify(slideshowStickers))

    if (slideshowMusic) {
      formData.append('music', slideshowMusic)
    }

    const response = await fetch(`${API_URL}/api/slideshows/create`, {
      method: 'POST',
      body: formData,
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        typeof result.detail === 'string'
          ? result.detail
          : 'Slideshow generation failed.',
      )
    }

    setSlideshowOutput(result.video_url)
  } catch (err) {
    setSlideshowError(
      err instanceof Error
        ? err.message
        : 'Unable to generate slideshow.',
    )
  } finally {
    setGeneratingSlideshow(false)
  }
}

  const handleCropPhoto = () => {
    if (!photoPreview || !photoDimensions) return

    const image = new window.Image()

    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = cropWidth
      canvas.height = cropHeight

      const context = canvas.getContext('2d')
      if (!context) return

      context.drawImage(
        image,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        cropWidth,
        cropHeight,
      )

const editedImage = canvas.toDataURL('image/png')
setCroppedPhoto(editedImage)
savePhotoHistory(editedImage)
    }

    image.src = photoPreview
  }

    const handleResizePhoto = () => {
    if (!photoPreview || resizeWidth <= 0 || resizeHeight <= 0) return

    const source = croppedPhoto || photoPreview
    const image = new window.Image()

    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = resizeWidth
      canvas.height = resizeHeight

      const context = canvas.getContext('2d')
      if (!context) return

      context.drawImage(
        image,
        0,
        0,
        resizeWidth,
        resizeHeight,
      )

      const editedImage = canvas.toDataURL('image/png')
setResizedPhoto(editedImage)
savePhotoHistory(editedImage)
    }

    image.src = source
  }

const handleAutoEnhancePhoto = () => {
  if (!photoPreview) return

  const source =
    transformedPhoto ||
    resizedPhoto ||
    croppedPhoto ||
    photoPreview

  const image = new window.Image()

  image.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight

    const context = canvas.getContext('2d')
    if (!context) return

    context.drawImage(image, 0, 0)

    const imageData = context.getImageData(
      0, 0, canvas.width, canvas.height
    )

    const pixels = imageData.data
    let total = 0
    let totalSquared = 0
    let count = 0

    for (let i = 0; i < pixels.length; i += 64) {
      const luminance =
        0.299 * pixels[i] +
        0.587 * pixels[i + 1] +
        0.114 * pixels[i + 2]

      total += luminance
      totalSquared += luminance * luminance
      count++
    }

    if (count === 0) return

    const average = total / count
    const variance = Math.max(
      0,
      totalSquared / count - average * average
    )
    const deviation = Math.sqrt(variance)

    const autoBrightness = Math.round(
      Math.max(85, Math.min(125, 100 + (128 - average) * 0.3))
    )

    const autoContrast = Math.round(
      Math.max(95, Math.min(125, 100 + (45 - deviation) * 0.5))
    )

    const autoSaturation = 115

    context.clearRect(0, 0, canvas.width, canvas.height)

    context.filter =
      `brightness(${autoBrightness}%) ` +
      `contrast(${autoContrast}%) ` +
      `saturate(${autoSaturation}%)`

    context.drawImage(image, 0, 0)

    const editedImage = canvas.toDataURL('image/png')

    setBrightness(autoBrightness)
    setContrast(autoContrast)
    setSaturation(autoSaturation)
    setEnhancedPhoto(editedImage)

    savePhotoHistory(editedImage)
  }

  image.src = source
}

    const handleEnhancePhoto = () => {
    if (!photoPreview) return

    const source = resizedPhoto || croppedPhoto || photoPreview
    const image = new window.Image()

    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight

      const context = canvas.getContext('2d')
      if (!context) return

      context.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`

      context.drawImage(image, 0, 0)

      const editedImage = canvas.toDataURL('image/png')
setEnhancedPhoto(editedImage)
savePhotoHistory(editedImage)
    }

    image.src = source
  }

    const handleTransformPhoto = () => {
    if (!photoPreview) return

    const source =
      enhancedPhoto || resizedPhoto || croppedPhoto || photoPreview

    const image = new window.Image()

    image.onload = () => {
      const radians = (photoRotation * Math.PI) / 180
      const rotated = photoRotation % 180 !== 0

      const canvas = document.createElement('canvas')

      canvas.width = rotated
        ? image.naturalHeight
        : image.naturalWidth

      canvas.height = rotated
        ? image.naturalWidth
        : image.naturalHeight

      const context = canvas.getContext('2d')
      if (!context) return

      context.translate(canvas.width / 2, canvas.height / 2)
      context.rotate(radians)

      context.scale(
        flipHorizontal ? -1 : 1,
        flipVertical ? -1 : 1,
      )

      context.drawImage(
        image,
        -image.naturalWidth / 2,
        -image.naturalHeight / 2,
      )

      const editedImage = canvas.toDataURL('image/png')
setTransformedPhoto(editedImage)
savePhotoHistory(editedImage)
    }

    image.src = source
  }

    const handleApplyPhotoFilter = (selectedFilter = photoFilter) => {
    if (!photoPreview) return

    const source =
      transformedPhoto ||
      enhancedPhoto ||
      resizedPhoto ||
      croppedPhoto ||
      photoPreview

    const image = new window.Image()

    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight

      const context = canvas.getContext('2d')
      if (!context) return

      const filters: Record<string, string> = {
        none: 'none',
        grayscale: 'grayscale(100%)',
        sepia: 'sepia(100%)',
        vintage: 'sepia(60%) contrast(110%) brightness(90%)',
        blur: 'blur(3px)',
        warm: 'sepia(30%) saturate(130%)',
        cool: 'hue-rotate(15deg) saturate(90%)',
instagram: 'contrast(110%) saturate(125%) sepia(10%)',
portrait: 'brightness(108%) contrast(95%) saturate(110%)',
cinematic: 'contrast(125%) saturate(80%) sepia(15%)',
bright: 'brightness(125%) contrast(105%) saturate(110%)',
blackwhite: 'grayscale(100%) contrast(120%)',
      }

      context.filter = filters[selectedFilter] || 'none'
      context.drawImage(image, 0, 0)

      const editedImage = canvas.toDataURL('image/png')
setFilteredPhoto(editedImage)
savePhotoHistory(editedImage)
    }

    image.src = source
  }
const handleResetAllPhotoEdits = () => {
  setCroppedPhoto('')
  setResizedPhoto('')
  setEnhancedPhoto('')
  setTransformedPhoto('')
  setFilteredPhoto('')

  setCropX(0)
  setCropY(0)
  setCropWidth(0)
  setCropHeight(0)

  setResizeWidth(1280)
  setResizeHeight(720)
  setMaintainAspectRatio(true)

  setBrightness(100)
  setContrast(100)
  setSaturation(100)

  setPhotoRotation(0)
  setFlipHorizontal(false)
  setFlipVertical(false)

  setPhotoFilter('none')

  setPhotoHistory([])
  setPhotoHistoryIndex(-1)

  setPhotoComparePosition(50)
}

const handleAnalyzeAutoCut = async () => {
  if (!autocutVideoId) {
    setAutocutError('Please select a video first.')
    return
  }

  setAutocutLoading(true)
  setAutocutError('')
  setAutocutCandidates([])
  setAutocutSelected([])
  setAutocutExportedClips([])

  try {
    const response = await fetch(
      `${API_URL}/api/autocut/analyze/${autocutVideoId}?clip_duration_seconds=${autocutDuration}`,
      { method: 'POST' },
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.detail || 'Video analysis failed.')
    }

    setAutocutCandidates(result.candidates || [])

    if (!result.candidates?.length) {
      setAutocutError('No significant scene changes found in this video.')
    }
  } catch (err) {
    setAutocutError(
      err instanceof Error ? err.message : 'AutoCut analysis failed.',
    )
  } finally {
    setAutocutLoading(false)
  }
}

const handleExportAutoCut = async () => {
  if (!autocutSelected.length) {
    setAutocutError('Please select at least one suggested clip.')
    return
  }

  setAutocutExporting(true)
  setAutocutError('')
  setAutocutExportedClips([])

  const exported = []

  try {
    for (const index of autocutSelected) {
      const candidate = autocutCandidates[index]

      const response = await fetch(`${API_URL}/api/clips/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: autocutVideoId,
          start_seconds: candidate.start_seconds,
          end_seconds: candidate.end_seconds,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Clip export failed.')
      }

      exported.push(result.clip || result)
      setAutocutExportedClips([...exported])
    }
  } catch (err) {
    setAutocutError(
      err instanceof Error ? err.message : 'Unable to export clips.',
    )
  } finally {
    setAutocutExporting(false)
    await loadVideos()
  }
}


const handleCreateCollage = async () => {
  if (collagePreviews.length < 2) {
    alert('Please select at least 2 photos.')
    return
  }

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  if (!ctx) return

  canvas.width = 1600
  canvas.height = 1200

  const images = await Promise.all(
    collagePreviews.map(
      (src) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new window.Image()
          image.onload = () => resolve(image)
          image.onerror = reject
          image.src = src
        }),
    ),
  )

  const count = images.length
  const gap = collageSpacing
  const columns =
    collageLayout === 'horizontal'
      ? count
      : collageLayout === 'vertical'
        ? 1
        : Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / columns)

  ctx.fillStyle = collageBackground
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const cellWidth = (canvas.width - gap * (columns + 1)) / columns
  const cellHeight = (canvas.height - gap * (rows + 1)) / rows

  images.forEach((image, index) => {
    const column = index % columns
    const row = Math.floor(index / columns)

    const x = gap + column * (cellWidth + gap)
    const y = gap + row * (cellHeight + gap)

    const scale = Math.max(
      cellWidth / image.width,
      cellHeight / image.height,
    )

    const width = image.width * scale
    const height = image.height * scale

    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, cellWidth, cellHeight)
    ctx.clip()

    ctx.drawImage(
      image,
      x + (cellWidth - width) / 2,
      y + (cellHeight - height) / 2,
      width,
      height,
    )

    ctx.restore()
  })

  setCollageOutput(canvas.toDataURL('image/png'))
}


const handleRemovePhotoBackground = async () => {
  if (!photoPreview || backgroundRemovalLoading) return

  const source =
    photoHistoryIndex >= 0
      ? photoHistory[photoHistoryIndex]
      : filteredPhoto ||
        transformedPhoto ||
        enhancedPhoto ||
        resizedPhoto ||
        croppedPhoto ||
        photoPreview

  setBackgroundRemovalLoading(true)
  setBackgroundRemovalError('')

  try {
    const imageResponse = await fetch(source)

    if (!imageResponse.ok) {
      throw new Error('Unable to read the current photo.')
    }

    const imageBlob = await imageResponse.blob()
    const formData = new FormData()

    formData.append('file', imageBlob, 'photo.png')

    const response = await fetch(
      `${API_URL}/api/background-remover/remove`,
      {
        method: 'POST',
        body: formData,
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        errorData.detail || 'Background removal failed.'
      )
    }

    const resultBlob = await response.blob()
    const resultUrl = URL.createObjectURL(resultBlob)

    if (backgroundRemovedPhoto) {
      URL.revokeObjectURL(backgroundRemovedPhoto)
    }

    setBackgroundRemovedPhoto(resultUrl)
  } catch (error) {
    setBackgroundRemovalError(
      error instanceof Error
        ? error.message
        : 'Unable to remove the background.'
    )
  } finally {
    setBackgroundRemovalLoading(false)
  }
}

    const savePhotoHistory = (imageData: string) => {
    const nextHistory = [
      ...photoHistory.slice(0, photoHistoryIndex + 1),
      imageData,
    ].slice(-20)

    setPhotoHistory(nextHistory)
    setPhotoHistoryIndex(nextHistory.length - 1)
  }

    const handleUndoPhoto = () => {
    if (photoHistoryIndex > 0) {
      const nextIndex = photoHistoryIndex - 1
      setPhotoHistoryIndex(nextIndex)
      setFilteredPhoto(photoHistory[nextIndex])
      setCroppedPhoto('')
      setResizedPhoto('')
      setEnhancedPhoto('')
      setTransformedPhoto('')
    }
  }

  const handleRedoPhoto = () => {
    if (photoHistoryIndex < photoHistory.length - 1) {
      const nextIndex = photoHistoryIndex + 1
      setPhotoHistoryIndex(nextIndex)
      setFilteredPhoto(photoHistory[nextIndex])
      setCroppedPhoto('')
      setResizedPhoto('')
      setEnhancedPhoto('')
      setTransformedPhoto('')
    }
  }
  return (
    <div className="min-h-screen bg-[#080b14] text-slate-100">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0c101c] p-6 md:flex md:flex-col">
          <div className="mb-12 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
              <Sparkles size={22} />
            </div>
            <div>
              <h1 className="text-lg font-bold">GatewayHill</h1>
              <p className="text-xs text-slate-400">AI Studio</p>
            </div>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon
              return (
                <button
  key={item.label}
  onClick={() => setActivePage(item.label)}
  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
    activePage === item.label
      ? 'bg-violet-600/20 text-violet-300'
      : 'text-slate-400 hover:bg-white/5 hover:text-white'
  }`}
>
                  <Icon size={18} />
                  {item.label}
                </button>
              )
            })}
          </nav>

          <div className="mt-auto rounded-2xl border border-violet-500/20 bg-violet-500/10 p-4">
            <Zap className="mb-3 text-violet-300" size={22} />
            <h3 className="font-semibold">Unlock your creativity</h3>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              Explore AI-powered tools to create professional content.
            </p>
            <button className="mt-4 w-full rounded-lg bg-violet-600 py-2 text-sm font-semibold hover:bg-violet-500">
              Explore plans
            </button>
          </div>

          <button className="mt-6 flex items-center gap-3 text-sm text-slate-400">
            <Settings size={18} /> Settings
          </button>
        </aside>

        <main className="min-w-0 flex-1">

<header className="relative flex h-20 items-center justify-between border-b border-white/10 px-5 md:px-10">
  <div className="flex min-w-0 items-center">
    <button
      type="button"
      onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
      className="mr-3 rounded-lg p-2 text-slate-300 hover:bg-white/10 md:hidden"
      aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
      aria-expanded={mobileMenuOpen}
    >
      {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
    </button>

    <div>
      <h2 className="text-xl font-bold">{activePage}</h2>
      <p className="hidden text-xs text-slate-400 sm:block">
        Your creative workspace
      </p>
    </div>
  </div>

  <div className="flex items-center gap-4">
    <button className="text-slate-400 hover:text-white">
      <Bell size={20} />
    </button>
    <div className="flex items-center gap-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 font-bold">
        G
      </div>
      <span className="hidden text-sm sm:block">Creator</span>
      <ChevronDown size={15} className="text-slate-400" />
    </div>
  </div>

  {mobileMenuOpen && (
    <div className="absolute left-0 right-0 top-full z-50 border-b border-white/10 bg-[#0c101c] p-4 shadow-xl md:hidden">
      <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
        Workspace
      </p>

      <nav className="space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setActivePage(item.label)
                setMobileMenuOpen(false)
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                activePage === item.label
                  ? 'bg-violet-600/20 text-violet-300'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={18} />
              {item.label}
            </button>
          )
        })}
      </nav>
    </div>
  )}
</header>


          <div className="mx-auto max-w-7xl space-y-9 p-5 md:p-10">

  {activePage === 'AI Voiceover' && (
    <section className="max-w-4xl space-y-6">
      <div>
        <p className="text-sm font-semibold text-violet-300">
          AI AUDIO STUDIO
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          AI Voiceover Generator
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Turn your written scripts into natural-sounding voiceovers.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl border border-white/10 bg-[#101624] p-6">
        <div>
          <label className="mb-2 block text-sm font-medium">
            Your script
          </label>
          <textarea
            value={voiceoverText}
            onChange={(event) => setVoiceoverText(event.target.value)}
            placeholder="Enter the text you want to convert into speech..."
            rows={7}
            className="w-full resize-y rounded-xl border border-white/10 bg-[#0c101c] p-4 text-sm text-white outline-none focus:border-violet-500"
          />
          <p className="mt-2 text-xs text-slate-500">
            {voiceoverText.length} characters
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
  <div>
    <label className="mb-2 block text-sm font-medium">
      Select voice
    </label>
    <select
      value={voiceoverVoice}
      onChange={(event) => setVoiceoverVoice(event.target.value)}
      className="w-full rounded-xl border border-white/10 bg-[#0c101c] p-3 text-sm text-white outline-none focus:border-violet-500"
    >
      <option value="lessac">Lessac - English (US)</option>
      <option value="hazel">Hazel - English (UK)</option>
    </select>
  </div>

  <div>
    <label className="mb-2 block text-sm font-medium">
      Speech speed: {voiceoverSpeed}
    </label>
    <input
      type="range"
      min="-5"
      max="5"
      step="1"
      value={voiceoverSpeed}
      onChange={(event) => setVoiceoverSpeed(Number(event.target.value))}
      className="w-full accent-violet-500"
    />
    <p className="mt-1 text-xs text-slate-500">
      Negative = slower | Positive = faster
    </p>
  </div>
</div>
<button
  onClick={handleGenerateVoiceover}
  disabled={generatingVoiceover}
  className="mt-5 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
>
  {generatingVoiceover ? 'Generating Voiceover...' : 'Generate Voiceover'}
</button>

{voiceoverError && (
  <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
    {voiceoverError}
  </div>
)}
{generatedVoiceover && (
  <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
    <p className="font-semibold text-emerald-300">
      Voiceover generated successfully!
    </p>

    <p className="mt-2 text-sm text-slate-300">
      Voice: {generatedVoiceover.voice} | Speed: {generatedVoiceover.speed}
    </p>

    <p className="mt-1 text-sm text-slate-300">
      Size: {(generatedVoiceover.size_bytes / 1024).toFixed(1)} KB
    </p>

    <audio
      controls
      preload="metadata"
      src={`${API_URL}${generatedVoiceover.preview_url}`}
      className="mt-5 w-full"
    />

    <a
      href={`${API_URL}${generatedVoiceover.download_url}`}
      download={generatedVoiceover.filename}
      className="mt-5 inline-flex items-center rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
    >
      Download MP3
    </a>
  </div>
)}
      </div>
    </section>
  )}
{activePage === 'Text-to-Video' && (
  <section className="max-w-5xl space-y-6">
    <div>
      <p className="text-sm font-semibold text-violet-300">
        AI VIDEO STUDIO
      </p>

      <h1 className="mt-2 text-3xl font-bold text-white">
        Text to Video
      </h1>

      <p className="mt-2 text-sm text-slate-400">
        Turn your written ideas into video content.
      </p>
    </div>

    <div className="rounded-2xl border border-white/10 bg-[#101624] p-6">
      <label className="mb-3 block text-sm font-medium text-white">
        Describe your video
      </label>

      <textarea
        value={textToVideoPrompt}
        onChange={(e) => setTextToVideoPrompt(e.target.value)}
        placeholder="Example: A beautiful sunset over green mountains..."
        rows={5}
        maxLength={2000}
        className="w-full resize-none rounded-xl border border-white/10 bg-[#0b1120] p-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-violet-500"
      />

      <p className="mt-2 text-right text-xs text-slate-500">
        {textToVideoPrompt.length}/2000 characters
      </p>

      {textToVideoError && (
        <p className="mt-3 text-sm text-red-400">
          {textToVideoError}
        </p>
      )}

      <button
        onClick={handleGenerateTextToVideo}
        disabled={generatingTextToVideo}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {generatingTextToVideo ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <WandSparkles size={18} />
            Generate Video
          </>
        )}
      </button>
    </div>

    {textToVideoJob && (
      <div className="rounded-2xl border border-white/10 bg-[#101624] p-6">
        <h2 className="text-lg font-semibold text-white">
          Generation Status
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          {textToVideoJob.stage}
        </p>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-violet-500 transition-all"
            style={{ width: `${textToVideoJob.progress}%` }}
          />
        </div>

        <p className="mt-2 text-sm text-slate-400">
          {textToVideoJob.progress}% complete
        </p>

        {textToVideoJob.status === 'completed' && (
          <div className="mt-6">
            <h3 className="mb-3 font-semibold text-white">
              Generated Video
            </h3>

            <video
              controls
              preload="metadata"
              className="w-full rounded-xl bg-black"
              src={`${API_URL}/api/text-to-video/${textToVideoJob.job_id}/preview`}
            />

            <a
              href={`${API_URL}/api/text-to-video/${textToVideoJob.job_id}/download`}
              download
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              <Video size={18} />
              Download MP4
            </a>

            <p className="mt-4 text-xs text-amber-300">
              Demo mode: This is a five-second placeholder video, not
              actual AI-generated footage. A video generation provider
              will be integrated in a future phase.
            </p>
          </div>
        )}

        {textToVideoJob.status === 'failed' && (
          <p className="mt-4 text-sm text-red-400">
            {textToVideoJob.error || 'Video generation failed.'}
          </p>
        )}
      </div>
    )}
  </section>
)}

{activePage === 'AI Image Studio' && (
  <section className="max-w-5xl space-y-6">
    <div>
      <p className="text-sm font-semibold text-violet-300">
        AI IMAGE STUDIO
      </p>

      <h1 className="mt-2 text-3xl font-bold text-white">
        Create Images
      </h1>

      <p className="mt-2 text-sm text-slate-400">
        Turn your written ideas into visual artwork.
      </p>
    </div>

    <div className="rounded-2xl border border-white/10 bg-[#101624] p-6">
      <label className="mb-3 block text-sm font-medium text-white">
        Describe your image
      </label>

      <textarea
        value={imagePrompt}
        onChange={(e) => setImagePrompt(e.target.value)}
        placeholder="Example: A beautiful sunset over green mountains..."
        rows={5}
        maxLength={2000}
        className="w-full resize-none rounded-xl border border-white/10 bg-[#0b1120] p-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-violet-500"
      />

      <p className="mt-2 text-right text-xs text-slate-500">
        {imagePrompt.length}/2000 characters
      </p>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-white">
            Image style
          </label>
          <select
            value={imageStyle}
            onChange={(e) => setImageStyle(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-violet-500"
          >
            <option value="realistic">Realistic</option>
            <option value="cinematic">Cinematic</option>
            <option value="anime">Anime</option>
            <option value="digital-art">Digital Art</option>
            <option value="3d-render">3D Render</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-white">
            Aspect ratio
          </label>
          <select
            value={imageAspectRatio}
            onChange={(e) => setImageAspectRatio(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-violet-500"
          >
            <option value="1:1">Square (1:1)</option>
            <option value="16:9">Landscape (16:9)</option>
            <option value="9:16">Portrait (9:16)</option>
            <option value="4:3">Standard (4:3)</option>
          </select>
        </div>
      </div>

      {imageStudioError && (
        <p className="mt-4 text-sm text-red-400">
          {imageStudioError}
        </p>
      )}

      <button
        onClick={handleGenerateImage}
        disabled={generatingImage}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {generatingImage ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <WandSparkles size={18} />
            Generate Image
          </>
        )}
      </button>
    </div>

    {imageStudioJob && (
      <div className="rounded-2xl border border-white/10 bg-[#101624] p-6">
        <h2 className="text-lg font-semibold text-white">
          Generation Status
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          {imageStudioJob.stage}
        </p>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-violet-500 transition-all"
            style={{ width: `${imageStudioJob.progress}%` }}
          />
        </div>

        <p className="mt-2 text-sm text-slate-400">
          {imageStudioJob.progress}% complete
        </p>

        {imageStudioJob.status === 'completed' && (
          <div className="mt-6">
            <h3 className="mb-3 font-semibold text-white">
              Generated Image
            </h3>

            <img
              src={`${API_URL}/api/image-studio/${imageStudioJob.job_id}/preview`}
              alt={imageStudioJob.prompt}
              className="w-full rounded-xl bg-black object-contain"
            />

            <p className="mt-3 text-sm text-slate-400">
              Resolution: {imageStudioJob.width} Ãƒâ€” {imageStudioJob.height}
            </p>

            <a
              href={`${API_URL}/api/image-studio/${imageStudioJob.job_id}/download`}
              download
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              <Image size={18} />
              Download PNG
            </a>

            <p className="mt-4 text-xs text-amber-300">
              Demo mode: This is a placeholder image rendered from your
              prompt, not actual AI-generated artwork. A real image
              generation provider will be integrated in a future phase.
            </p>
          </div>
        )}

        {imageStudioJob.status === 'failed' && (
          <p className="mt-4 text-sm text-red-400">
            {imageStudioJob.error || 'Image generation failed.'}
          </p>
        )}
      </div>
    )}
  </section>
)}
  {activePage === 'AI Assistant' && (
    <section className="max-w-5xl space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-violet-400">
          GatewayHill AI Studio
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">
          AI Content Assistant
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Generate scripts, content ideas, captions, hashtags, and creative prompts.
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#101624] p-6 space-y-5">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            What do you want to create?
          </label>
          <select
            value={aiTask}
            onChange={(e) => setAiTask(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-white"
          >
            <option value="content_ideas">Social Media Content Ideas</option>
            <option value="video_script">Video Script</option>
            <option value="image_prompt">AI Image Prompt</option>
            <option value="video_prompt">AI Video Prompt</option>
            <option value="captions_hashtags">Captions and Hashtags</option>
            <option value="content_improvement">Improve Existing Content</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Describe your topic or request
          </label>
          <textarea
            value={aiUserInput}
            onChange={(e) => setAiUserInput(e.target.value)}
            placeholder="Example: Create engaging Instagram content about AI tools for small businesses..."
            rows={5}
            className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-4 text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Platform
            </label>
            <select
              value={aiPlatform}
              onChange={(e) => setAiPlatform(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-white"
            >
              <option value="Instagram">Instagram</option>
              <option value="YouTube">YouTube</option>
              <option value="Facebook">Facebook</option>
              <option value="LinkedIn">LinkedIn</option>
              <option value="TikTok">TikTok</option>
              <option value="general">General</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Writing tone
            </label>
            <select
              value={aiTone}
              onChange={(e) => setAiTone(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-white"
            >
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="engaging">Engaging</option>
              <option value="creative">Creative</option>
              <option value="informative">Informative</option>
              <option value="persuasive">Persuasive</option>
            </select>
          </div>
        </div>

        {aiAssistantError && (
          <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
            {aiAssistantError}
          </p>
        )}

        <button
          onClick={handleGenerateAIContent}
          disabled={generatingAI}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generatingAI ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles size={18} />
              Generate Content
            </>
          )}
        </button>
      </div>

      {aiGeneratedContent && (
        <div className="rounded-2xl border border-white/10 bg-[#101624] p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">
              Generated Content
            </h2>
            <button
              onClick={() => navigator.clipboard.writeText(aiGeneratedContent)}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Copy Content
            </button>
          </div>
          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-slate-300">
            {aiGeneratedContent}
          </pre>
        </div>
      )}

      <p className="text-xs text-slate-500">
        AI Assistant runs locally using Ollama and the Qwen 2.5 model.
      </p>
    </section>
  )}

 {(activePage === 'Dashboard' || activePage === 'AI Video Clipper') && (
    <>
        {activePage === 'Dashboard' && (
        <>
      <section className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div>
                <p className="text-sm text-violet-300">WELCOME TO GATEWAYHILL</p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                  Create something amazing.
                </h1>
                <p className="mt-3 text-sm text-slate-400">
                  Turn your ideas and videos into professional content with AI.
                </p>
              </div>

              <button
  type="button"
  onClick={() => setActivePage('AI Video Clipper')}
  className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-violet-900/30 hover:bg-violet-500"
>
  <Plus size={18} /> New project
</button>
            </section>

            <section className="grid gap-4 md:grid-cols-3">
              {[
              { title: 'Total projects', value: String(videos.length), icon: FolderOpen },
              { title: 'Videos uploaded', value: String(videos.length), icon: Video },
                       { title: 'AI credits used', value: '0', icon: Zap },
              ].map((stat) => {
                const Icon = stat.icon
                return (
                  <div key={stat.title} className="rounded-2xl border border-white/10 bg-[#101624] p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-400">{stat.title}</p>
                      <Icon size={19} className="text-violet-300" />
                    </div>
                    <p className="mt-5 text-3xl font-bold">{stat.value}</p>
                  </div>
                )
              })}
            </section>

            <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
              <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/70 to-[#111827] p-7 md:p-9">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                  <Scissors size={25} />
                </div>
                <p className="text-sm font-semibold text-violet-300">
                  AI VIDEO CLIPPER
                </p>
                <h2 className="mt-3 max-w-lg text-2xl font-bold md:text-3xl">
                  Turn long videos into engaging short clips.
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-6 text-slate-400">
                  Upload your video and prepare it for YouTube Shorts,
                  Instagram Reels and TikTok.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".mp4,.mov,video/mp4,video/quicktime"
                  className="hidden"
                  onChange={handleUpload}
                />

                <label
  htmlFor="gatewayhill-video-upload"
  className={`mt-7 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold ${
    uploading
      ? 'cursor-not-allowed opacity-60'
      : 'cursor-pointer bg-white text-slate-950 hover:bg-slate-200'
  }`}
>
                  {uploading ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Upload size={17} />
                  )}
                  {uploading ? 'Uploading...' : 'Upload video'}
               </label>

                {uploading && (
                  <p className="mt-3 text-sm text-violet-300">
                    Please wait while your video is being uploaded.
                  </p>
                )}

                {error && (
                  <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                    <AlertCircle size={18} className="shrink-0" />
                    {error}
                  </div>
                )}

                {uploadedVideo && (
                  <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                      <CheckCircle2 size={18} />
                      Video uploaded successfully!
                    </div>
                    <p className="mt-2 break-all text-sm text-slate-300">
                      {uploadedVideo.original_filename}
                    </p>
                    <p className="mt-2 break-all text-xs text-slate-400">
                      Video ID: {uploadedVideo.id}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Size: {(uploadedVideo.size_bytes / (1024 * 1024)).toFixed(2)} MB
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
  Duration: {uploadedVideo.duration_seconds ?? 'N/A'} seconds
</p>
<p className="mt-1 text-xs text-slate-300">
  Resolution: {uploadedVideo.resolution ?? 'N/A'}
</p>
<p className="mt-1 text-xs text-slate-300">
  Frame rate: {uploadedVideo.frame_rate ?? 'N/A'} FPS
</p>
                    <p className="mt-1 text-xs text-emerald-300">
                      Status: {uploadedVideo.status}
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#101624] p-7">
                <WandSparkles size={25} className="text-violet-300" />
                <h2 className="mt-5 text-xl font-bold">Create with AI</h2>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Start with a simple idea and explore creative AI tools.
                </p>

                <button
  type="button"
  onClick={() => setActivePage('Text-to-Video')}
  className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-3 text-left transition hover:bg-violet-500/10"
>
  <Video size={19} className="text-violet-300" />
  <span className="text-sm">Video creation</span>
</button>

<button
  type="button"
  onClick={() => setActivePage('AI Image Studio')}
  className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-3 text-left transition hover:bg-violet-500/10"
>
  <Image size={19} className="text-violet-300" />
  <span className="text-sm">Image generation</span>
</button>
              </div>
            </section>

            <section>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">Recent projects</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Your latest creative work
                  </p>
                </div>
                <button className="text-sm text-violet-300">View all</button>
              </div>

              {loadingVideos ? (
  <div className="rounded-2xl border border-white/10 bg-[#101624] p-8 text-center text-slate-400">
    Loading your projects...
  </div>
) : videos.length === 0 ? (
  <div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#101624] p-8 text-center">
    <Play size={24} className="text-slate-400" />
    <h3 className="mt-4 font-semibold">No projects yet</h3>
    <p className="mt-2 max-w-sm text-sm text-slate-400">
      Your video and content projects will appear here once you start creating.
    </p>
  </div>
) : (
  <div className="grid gap-4 md:grid-cols-2">
    {videos.map((video) => (
      <div
        key={video.id}
        className="rounded-2xl border border-white/10 bg-[#101624] p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-xl bg-violet-500/10 p-3 text-violet-300">
              <Video size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-semibold">
                {video.original_filename}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {(video.size_bytes / (1024 * 1024)).toFixed(2)} MB
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
  {video.duration_seconds != null && (
    <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300">
      {video.duration_seconds}s
    </span>
  )}

  {video.resolution && (
    <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300">
      {video.resolution}
    </span>
  )}

  {video.video_codec && (
    <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300">
      {video.video_codec.toUpperCase()}
    </span>
  )}
</div>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
            {video.status}
          </span>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Uploaded: {new Date(video.created_at).toLocaleString()}
        </p>
        <p className="mt-2 break-all text-xs text-slate-500">
          ID: {video.id}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
  <button
    onClick={() => {
      setSelectedVideo(video)
      setClipStart(0)
      setClipEnd(video.duration_seconds ?? 0)
    }}
    className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
  >
    <Play size={16} />
    Open in Clipper
  </button>

  <button
    onClick={() => {
  setEditorVideo(video)
  setEditorStart(0)
  setEditorEnd(video.duration_seconds ?? 0)
  setEditorPlayhead(0)
  setEditorCutStart(null)
  setEditorCutEnd(null)
  setEditorExport(null)
  setEditorError('')
  setActivePage('Video Editor')
}}
    className="flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-300 hover:bg-cyan-500/20"
  >
    <Video size={16} />
    Open in Editor
  </button>
</div>
      </div>
    ))}
  </div>
)}
            </section>
            </>
      )}

            {activePage === 'AI Video Clipper' && (
        <section className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-violet-400">
                GATEWAYHILL STUDIO
              </p>
              <h1 className="mt-2 text-3xl font-bold text-white">
                AI Video Clipper
              </h1>
              <p className="mt-2 text-slate-400">
                Upload a video, select your clip, and create short videos.
              </p>
            </div>

            <button
  type="button"
  onClick={loadVideos}
  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/5"
>
  Refresh Videos
</button>
          </div>

          <section className="space-y-6 rounded-2xl border border-violet-500/20 bg-[#101624] p-6">

    {/* Video Upload */}
  <div>
    <h2 className="text-lg font-semibold text-white">
      Upload your video
    </h2>
    <p className="mt-1 text-sm text-slate-400">
      MP4 and MOV formats supported.
    </p>

    <input
  id="clipper-video-upload"
  type="file"
  accept=".mp4,.mov,video/mp4,video/quicktime"
  className="hidden"
  disabled={uploading}
  onChange={handleUpload}
/>

<label
  htmlFor="clipper-video-upload"
  className={`mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold ${
    uploading
      ? 'cursor-not-allowed opacity-50'
      : 'cursor-pointer bg-violet-600 text-white hover:bg-violet-500'
  }`}
>
  <Upload size={17} />
  {uploading ? 'Uploading...' : 'Upload Video'}
</label>
  </div>

  <div className="border-t border-white/10" />

  {/* Photo to Video */}
  <div>
    <h2 className="text-lg font-semibold text-white">
      Create Video Using Photos
    </h2>
    <p className="mt-1 text-sm text-slate-400">
      Select multiple photos and turn them into a video slideshow.
    </p>

    <input
      ref={slideshowInputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      className="hidden"
      onChange={handleSlideshowPhotos}
    />

    <button
      onClick={() => slideshowInputRef.current?.click()}
      className="mt-4 flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-5 py-3 text-sm font-semibold text-violet-300 hover:bg-violet-500/20"
    >
      <Upload size={17} />
      Add Photos
    </button>

    <p className="mt-3 text-xs text-slate-500">
      JPG, PNG and WebP. Maximum 20 photos, 20 MB each.
    </p>

    {slideshowPreviews.length > 0 && (
      <div className="mt-5">
        <h3 className="mb-3 text-sm font-semibold text-white">
          Selected Photos ({slideshowFiles.length}/20)
        </h3>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {slideshowPreviews.map((preview, index) => (
            <div
              key={`${slideshowFiles[index].name}-${index}`}
              className="relative overflow-hidden rounded-xl border border-white/10"
            >
              <img
                src={preview}
                alt={`Slideshow photo ${index + 1}`}
                className="h-28 w-full object-cover"
              />

              <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
                Photo {index + 1}
              </span>

              <button
                type="button"
                onClick={() => removeSlideshowPhoto(index)}
                className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-1 text-xs text-white hover:bg-red-600"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>

  {/* Photo Duration */}
  <div className="border-t border-white/10 pt-5">
    <label className="block text-sm font-semibold text-white">
      Duration per photo
    </label>

    <select
      value={slideshowDuration}
      onChange={(event) =>
        setSlideshowDuration(Number(event.target.value))
      }
      className="mt-3 w-full rounded-xl border border-white/10 bg-[#172033] p-3 text-sm text-white sm:w-64"
    >
      <option value={2}>2 seconds</option>
      <option value={3}>3 seconds</option>
      <option value={4}>4 seconds</option>
      <option value={5}>5 seconds</option>
      <option value={7}>7 seconds</option>
      <option value={10}>10 seconds</option>
    </select>
  </div>

  {/* Optional Background Music */}
  <div className="border-t border-white/10 pt-5">
    <h3 className="text-sm font-semibold text-white">
      Background Music (Optional)
    </h3>

    <p className="mt-1 text-sm text-slate-400">
      Add your own music to your photo slideshow.
    </p>

    <input
      ref={slideshowMusicInputRef}
      type="file"
      accept="audio/mpeg,audio/wav,audio/mp3"
      className="hidden"
      onChange={(event) => {
        const file = event.target.files?.[0]
        if (!file) return

        if (file.size > 50 * 1024 * 1024) {
          setSlideshowError('Music file must not exceed 50 MB.')
          event.target.value = ''
          return
        }

        setSlideshowError('')
        setSlideshowMusic(file)
        event.target.value = ''
      }}
    />

    <button
      type="button"
      onClick={() => slideshowMusicInputRef.current?.click()}
      className="mt-3 rounded-xl border border-white/10 px-4 py-3 text-sm text-white hover:bg-white/5"
    >
      Choose Music File
    </button>

    {slideshowMusic && (
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white/5 p-3">
        <span className="truncate text-sm text-violet-300">
          {slideshowMusic.name}
        </span>

        <button
          type="button"
          onClick={() => setSlideshowMusic(null)}
          className="text-sm text-red-400"
        >
          Remove
        </button>
      </div>
    )}

    <label className="mt-5 block text-sm text-white">
      Music Volume: {slideshowMusicVolume}%
    </label>

    <input
      type="range"
      min="0"
      max="100"
      value={slideshowMusicVolume}
      onChange={(event) =>
        setSlideshowMusicVolume(Number(event.target.value))
      }
      className="mt-3 w-full accent-violet-500"
    />
  </div>


{/* Slideshow Text and Social Stickers */}
<div className="border-t border-white/10 pt-5 space-y-5">
  <div>
    <h3 className="text-sm font-semibold text-white">
      Custom Text Overlay
    </h3>

    <input
      type="text"
      value={slideshowCustomText}
      onChange={(event) => setSlideshowCustomText(event.target.value)}
      placeholder="Enter your custom text..."
      maxLength={100}
      className="mt-3 w-full rounded-xl border border-white/10 bg-[#172033] p-3 text-sm text-white"
    />

    <div className="mt-3 grid grid-cols-2 gap-3">
      <div>
        <label className="text-xs text-slate-400">Text Color</label>
        <input
          type="color"
          value={slideshowTextColor}
          onChange={(event) => setSlideshowTextColor(event.target.value)}
          className="mt-2 h-10 w-full rounded-lg"
        />
      </div>

      <div>
        <label className="text-xs text-slate-400">
          Font Size: {slideshowTextSize}px
        </label>
        <input
          type="range"
          min="18"
          max="72"
          value={slideshowTextSize}
          onChange={(event) => setSlideshowTextSize(Number(event.target.value))}
          className="mt-4 w-full accent-violet-500"
        />
      </div>
    </div>

    <label className="mt-4 block text-xs text-slate-400">
      Text Position
    </label>
    <select
      value={slideshowTextPosition}
      onChange={(event) => setSlideshowTextPosition(event.target.value)}
      className="mt-2 w-full rounded-xl border border-white/10 bg-[#172033] p-3 text-sm text-white"
    >
      <option value="top">Top</option>
      <option value="center">Center</option>
      <option value="bottom">Bottom</option>
    </select>
  </div>

  <div>
  <div className="flex items-center justify-between">
    <h3 className="text-sm font-semibold text-white">
      Social Media Stickers
    </h3>

    <button
      type="button"
      onClick={() => setSlideshowStickers([])}
      className="text-xs text-red-400 hover:text-red-300"
    >
      Clear All
    </button>
  </div>

  <p className="mt-1 text-xs text-slate-400">
    Choose stickers, add multiple copies, and drag them anywhere on your video.
  </p>

  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
    {SLIDESHOW_STICKER_OPTIONS.map((option) => (
      <button
        key={option.type}
        type="button"
        onClick={() =>
          setSlideshowStickers((current) => [
            ...current,
            {
              id: `${Date.now()}-${Math.random()}`,
              type: option.type,
              x: 0.5,
              y: 0.5,
            },
          ])
        }
        className="rounded-lg border border-white/10 bg-white/5 px-3 py-3 text-sm text-white hover:border-violet-500 hover:bg-violet-500/10"
      >
        <span className="mr-2">{option.emoji}</span>
        {option.label}
      </button>
    ))}
  </div>

  <div className="mt-5">
    <p className="mb-2 text-xs font-medium text-slate-300">
      Video Sticker Preview
    </p>

    <div
      ref={slideshowPreviewRef}
      className="relative aspect-video w-full touch-none overflow-hidden rounded-xl border border-white/10 bg-black"
    >
      {slideshowPreviews.length > 0 ? (
        <img
          src={slideshowPreviews[0]}
          alt="Slideshow preview"
          className="h-full w-full object-contain"
          draggable={false}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-sm text-slate-500">
          Upload photos to preview stickers
        </div>
      )}

      {slideshowStickers.map((sticker) => {
        const option = SLIDESHOW_STICKER_OPTIONS.find(
          (item) => item.type === sticker.type
        )

        return (
          <div
            key={sticker.id}
            role="button"
            tabIndex={0}
            aria-label={`Move ${option?.label ?? 'sticker'}`}
            onPointerDown={(event) => {
              event.preventDefault()
              event.currentTarget.setPointerCapture(event.pointerId)
              setDraggingStickerId(sticker.id)
            }}
            onPointerMove={(event) => {
              if (
                draggingStickerId !== sticker.id ||
                !slideshowPreviewRef.current
              ) return

              const rect = slideshowPreviewRef.current.getBoundingClientRect()

              const x = Math.max(
                0,
                Math.min(1, (event.clientX - rect.left) / rect.width)
              )

              const y = Math.max(
                0,
                Math.min(1, (event.clientY - rect.top) / rect.height)
              )

              setSlideshowStickers((current) =>
                current.map((item) =>
                  item.id === sticker.id ? { ...item, x, y } : item
                )
              )
            }}
            onPointerUp={() => setDraggingStickerId(null)}
            onPointerCancel={() => setDraggingStickerId(null)}
            style={{
              position: 'absolute',
              left: `${sticker.x * 100}%`,
              top: `${sticker.y * 100}%`,
              transform: 'translate(-50%, -50%)',
              touchAction: 'none',
              cursor: draggingStickerId === sticker.id ? 'grabbing' : 'grab',
            }}
            className="select-none rounded-lg border border-white/30 bg-violet-700/90 px-3 py-2 text-sm font-bold text-white shadow-lg"
          >
            {option?.emoji} {option?.label}
          </div>
        )
      })}
    </div>

    <p className="mt-2 text-xs text-slate-400">
      Drag stickers to position them. Add the same sticker more than once if needed.
    </p>
  </div>
</div>
</div>

<button
  type="button"
  onClick={handleGenerateSlideshow}
  disabled={generatingSlideshow || slideshowFiles.length === 0}
  className="w-full rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
>
  {generatingSlideshow ? 'Generating Slideshow...' : 'Generate Slideshow'}
</button>
  {slideshowError && (
    <p className="text-sm text-red-400">
      {slideshowError}
    </p>
  )}

  {error && (
    <p className="text-sm text-red-400">{error}</p>
  )}
{generatingSlideshow && (
  <p className="text-sm text-violet-300">
    Generating your slideshow video...
  </p>
)}

{slideshowOutput && (
  <video
    src={slideshowOutput}
    controls
    className="mt-4 w-full rounded-xl"
  />
)}
</section>

          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white">
                Your uploaded videos
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Select a video to open the clipping workspace.
              </p>
            </div>
{deleteError && (
  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
    {deleteError}
  </div>
)}

            {loadingVideos ? (
              <div className="rounded-xl border border-white/10 bg-[#101624] p-8 text-center text-slate-400">
                Loading videos...
              </div>
            ) : videos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#101624] p-10 text-center">
                <Video size={32} className="mx-auto text-slate-500" />
                <p className="mt-3 font-semibold text-white">
                  No videos uploaded yet
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Upload your first video to start clipping.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {videos.map((video) => (
                  <div
                    key={video.id}
                    className="rounded-xl border border-white/10 bg-[#101624] p-5"
                  >
                    <h3 className="truncate font-semibold text-white">
                      {video.original_filename}
                    </h3>

                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-400">
                      <span>{video.duration_seconds ?? 'N/A'} seconds</span>
                      <span>{video.resolution ?? 'N/A'}</span>
                      <span>
                        {(video.size_bytes / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedVideo(video)
                        setClipStart(0)
                        setClipEnd(video.duration_seconds ?? 0)
                      }}
                      className="mt-4 flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
                    >
                      <Scissors size={16} />
                      Open in Clipper
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </section>
      )}
            {selectedVideo && (
  <section className="rounded-2xl border border-violet-500/20 bg-[#101624] p-6">
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-semibold text-violet-300">
          GATEWAYHILL VIDEO CLIPPER
        </p>
        <h2 className="mt-2 text-xl font-bold">
          {selectedVideo.original_filename}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Preview your uploaded video
        </p>
      </div>

      <button
        onClick={() => setSelectedVideo(null)}
        className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
      >
        Close preview
      </button>
    </div>
<div className="mt-5">
  <button
    onClick={handleDownloadSrt}
    disabled={generatingSrt}
    className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {generatingSrt ? 'Generating subtitles...' : 'Download SRT Subtitles'}
  </button>

  {captionError && (
    <p className="mt-3 text-sm text-red-400">
      {captionError}
    </p>
  )}
</div>
<div className="mt-6 rounded-xl border border-cyan-500/20 bg-[#0c101c] p-5">
  <div className="mb-4">
    <p className="text-sm font-semibold text-cyan-300">
      SMART REFRAMING
    </p>
    <h3 className="mt-2 text-lg font-bold text-white">
      Convert to Vertical Video (9:16)
    </h3>
    <p className="mt-1 text-sm text-slate-400">
      Create a 1080 Ãƒâ€” 1920 vertical video for Instagram Reels,
      YouTube Shorts and TikTok.
    </p>
  </div>

  <button
    onClick={handleGenerateReframe}
    disabled={generatingReframe}
    className="flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {generatingReframe
      ? 'Creating vertical video...'
      : 'Reframe to 9:16'}
  </button>

  {generatingReframe && (
    <p className="mt-3 text-sm text-cyan-300">
      Processing video with FFmpeg. Please wait...
    </p>
  )}

  {reframeError && (
    <p className="mt-3 text-sm text-red-400">
      {reframeError}
    </p>
  )}

  {reframedVideo && (
    <div className="mt-5 space-y-4">
      <div>
        <p className="font-semibold text-emerald-400">
          Vertical video created successfully!
        </p>
        <p className="mt-1 text-sm text-slate-400">
          Resolution: {reframedVideo.resolution}
        </p>
      </div>

      <div className="mx-auto max-w-sm overflow-hidden rounded-xl bg-black">
        <video
          key={reframedVideo.filename}
          src={`${API_URL}${reframedVideo.stream_url}`}
          controls
          playsInline
          preload="metadata"
          className="max-h-[600px] w-full"
        >
          Your browser does not support video playback.
        </video>
      </div>

      <a
        href={`${API_URL}${reframedVideo.download_url}`}
        download={reframedVideo.filename}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
      >
        Download Vertical Video
      </a>
    </div>
  )}
</div>
<div className="mt-6 rounded-xl border border-purple-500/20 bg-[#0c101c] p-5">
  <div className="mb-4">
    <p className="text-sm font-semibold text-purple-300">
      AI SUBJECT TRACKING
    </p>

    <h3 className="mt-2 text-lg font-bold text-white">
      Keep Your Subject in Focus
    </h3>

    <p className="mt-1 text-sm text-slate-400">
      Automatically detect and follow a person while converting
      landscape videos into vertical 9:16 videos.
    </p>
  </div>

  <button
    onClick={handleTrackSubject}
    disabled={trackingSubject}
    className="flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {trackingSubject
      ? 'Tracking subject...'
      : 'Generate with AI Subject Tracking'}
  </button>

  {trackingSubject && (
    <p className="mt-3 text-sm text-purple-300">
      AI is detecting and tracking the subject frame by frame.
      Processing may take some time.
    </p>
  )}

  {subjectTrackingError && (
    <p className="mt-3 text-sm text-red-400">
      {subjectTrackingError}
    </p>
  )}

  {trackedVideo && (
    <div className="mt-5 space-y-4">
      <div>
        <p className="font-semibold text-emerald-400">
          AI subject tracking completed successfully!
        </p>

        <p className="mt-1 text-sm text-slate-400">
          Resolution: {trackedVideo.resolution}
        </p>

        <p className="mt-1 text-sm text-slate-400">
          Detected frames: {trackedVideo.detected_frames} / {trackedVideo.total_frames}
        </p>
        <div>
  <p className="text-sm text-gray-400">Processing Time</p>
  <p className="text-lg font-semibold text-white">
    {trackedVideo.processing_time_seconds.toFixed(2)} seconds
  </p>
</div>
      </div>

      <div className="mx-auto max-w-sm overflow-hidden rounded-xl bg-black">
        <video
          key={trackedVideo.filename}
          src={`${API_URL}${trackedVideo.stream_url}`}
          controls
          playsInline
          preload="metadata"
          className="max-h-[600px] w-full"
        >
          Your browser does not support video playback.
        </video>
      </div>

      <a
        href={`${API_URL}${trackedVideo.download_url}`}
        download={trackedVideo.filename}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
      >
        Download Subject-Tracked Video
      </a>
    </div>
  )}
</div>
    <div className="overflow-hidden rounded-xl bg-black">
      <video
        key={selectedVideo.id}
        src={`${API_URL}/api/videos/${selectedVideo.id}/stream`}
        controls
        playsInline
        preload="metadata"
        className="max-h-[520px] w-full"
      >
        Your browser does not support video playback.
      </video>
    </div>

    <div className="mt-5 grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl bg-white/5 p-4">
        <p className="text-xs text-slate-400">Duration</p>
        <p className="mt-2 font-semibold">
          {selectedVideo.duration_seconds ?? 'N/A'} seconds
        </p>
      </div>

      <div className="rounded-xl bg-white/5 p-4">
        <p className="text-xs text-slate-400">Resolution</p>
        <p className="mt-2 font-semibold">
          {selectedVideo.resolution ?? 'N/A'}
        </p>
      </div>

      <div className="rounded-xl bg-white/5 p-4">
        <p className="text-xs text-slate-400">Video codec</p>
        <p className="mt-2 font-semibold">
          {selectedVideo.video_codec?.toUpperCase() ?? 'N/A'}
        </p>
      </div>
    </div>
    <div className="mt-6 rounded-xl border border-white/10 bg-[#0c101c] p-5">
  <div className="mb-5">
    <h3 className="text-lg font-bold">Clip timeline</h3>
    <p className="mt-1 text-sm text-slate-400">
      Choose the section you want to extract from your video.
    </p>
  </div>

  <div className="grid gap-5 sm:grid-cols-2">
    <div>
      <label className="text-sm text-slate-400">
        Start time (seconds)
      </label>
      <input
        type="number"
        min="0"
        max={selectedVideo.duration_seconds ?? 0}
        step="0.1"
        value={clipStart}
        onChange={(event) => {
          const value = Number(event.target.value)
          const duration = selectedVideo.duration_seconds ?? 0

          if (Number.isFinite(value)) {
            const safeValue = Math.min(duration, Math.max(0, value))
            setClipStart(safeValue)

            if (safeValue >= clipEnd) {
              setClipEnd(duration)
            }
          }
        }}
        className="mt-2 w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-violet-500"
      />
    </div>

    <div>
      <label className="text-sm text-slate-400">
        End time (seconds)
      </label>
      <input
        type="number"
        min={clipStart}
        max={selectedVideo.duration_seconds ?? 0}
        step="0.1"
        value={clipEnd}
        onChange={(event) => {
          const value = Number(event.target.value)
          const duration = selectedVideo.duration_seconds ?? 0

          if (Number.isFinite(value)) {
            setClipEnd(Math.min(duration, Math.max(clipStart, value)))
          }
        }}
        className="mt-2 w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-violet-500"
      />
    </div>
  </div>

  <div className="mt-6">
    <div className="mb-2 flex justify-between text-xs text-slate-400">
      <span>Clip selection</span>
      <span>{selectedVideo.duration_seconds ?? 0}s total</span>
    </div>

    <div className="h-3 overflow-hidden rounded-full bg-white/10">
      <div
        className="h-full rounded-full bg-violet-500"
        style={{
          marginLeft: `${
            selectedVideo.duration_seconds
              ? (clipStart / selectedVideo.duration_seconds) * 100
              : 0
          }%`,
          width: `${
            selectedVideo.duration_seconds
              ? ((clipEnd - clipStart) / selectedVideo.duration_seconds) * 100
              : 0
          }%`,
        }}
      />
    </div>
  </div>

  <div className="mt-5 rounded-lg bg-violet-500/10 p-4">
    <p className="text-sm text-slate-400">Selected clip duration</p>
    <p className="mt-1 text-2xl font-bold text-violet-300">
      {Math.max(0, clipEnd - clipStart).toFixed(1)} seconds
    </p>
  </div>

  <button
  onClick={handleGenerateClip}
  disabled={generatingClip || clipEnd <= clipStart}
  className="mt-5 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
>
  {generatingClip ? (
    <Loader2 size={17} className="animate-spin" />
  ) : (
    <Scissors size={17} />
  )}
  {generatingClip ? 'Generating Clip...' : 'Generate Clip'}
</button>
{clipError && (
  <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
    {clipError}
  </div>
)}

{generatedClip && (
  <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
    <div className="flex items-center gap-2 font-semibold text-emerald-300">
      <CheckCircle2 size={19} />
      Clip generated successfully!
    </div>

    <p className="mt-3 text-sm text-slate-300">
      Duration: {generatedClip.duration_seconds} seconds
    </p>

    <p className="mt-1 text-sm text-slate-300">
      Size: {(generatedClip.size_bytes / (1024 * 1024)).toFixed(2)} MB
    </p>

    <video
      key={generatedClip.id}
      src={`${API_URL}/api/clips/${generatedClip.id}/stream`}
      controls
      playsInline
      className="mt-5 max-h-[400px] w-full rounded-xl bg-black"
    />

    <a
      href={`${API_URL}/api/clips/${generatedClip.id}/download`}
      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
    >
      <Upload size={17} />
      Download Clip
    </a>
  </div>
)}
</div>
  </section>
)}
    </>
  )}


{activePage === 'My Projects' && (
  <section className="space-y-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-violet-400">
          GATEWAYHILL STUDIO
        </p>
        <h1 className="mt-2 text-3xl font-bold text-white">
          My Projects
        </h1>
        <p className="mt-2 text-slate-400">
          Manage your uploaded videos and creative projects.
        </p>
      </div>

     <button
  type="button"
  onClick={loadVideos}
  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/5"
>
  Refresh Projects
</button>
    </div>

    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
        <p className="text-sm text-slate-400">Total Projects</p>
        <p className="mt-3 text-3xl font-bold text-white">
          {videos.length}
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
        <p className="text-sm text-slate-400">Videos Uploaded</p>
        <p className="mt-3 text-3xl font-bold text-white">
          {videos.length}
        </p>
      </div>
    </div>

    {loadingVideos ? (
      <div className="rounded-2xl border border-white/10 bg-[#101624] p-8 text-center text-slate-400">
        Loading your projects...
      </div>
    ) : videos.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-white/15 bg-[#101624] p-12 text-center">
        <FolderOpen size={36} className="mx-auto text-slate-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          No projects yet
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Upload your first video from the Dashboard to get started.
        </p>
        <button
          onClick={() => setActivePage('Dashboard')}
          className="mt-5 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500"
        >
          Go to Dashboard
        </button>
      </div>
    ) : (
      <div className="grid gap-4 md:grid-cols-2">
        {videos.map((video) => (
          <div
            key={video.id}
            className="rounded-2xl border border-white/10 bg-[#101624] p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-xl bg-violet-500/10 p-3 text-violet-300">
                  <Video size={22} />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-white">
                    {video.original_filename}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {(video.size_bytes / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
                {video.status}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-400">
              {video.duration_seconds != null && (
                <span>{video.duration_seconds}s</span>
              )}
              {video.resolution && (
                <span>{video.resolution}</span>
              )}
              {video.video_codec && (
                <span>{video.video_codec.toUpperCase()}</span>
              )}
            </div>

            <p className="mt-4 text-xs text-slate-500">
              Uploaded: {new Date(video.created_at).toLocaleString()}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setSelectedVideo(video)
                  setClipStart(0)
                  setClipEnd(video.duration_seconds ?? 0)
                  setActivePage('Dashboard')
                }}
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
              >
                Open in Clipper
              </button>

              <button
                onClick={() => {
                  setEditorVideo(video)
                  setEditorStart(0)
                  setEditorEnd(video.duration_seconds ?? 0)
                  setEditorPlayhead(0)
                  setEditorExport(null)
                  setEditorError('')
                  setActivePage('Video Editor')
                }}
                className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-300 hover:bg-cyan-500/20"
              >
                Open in Editor
              </button>

            </div>
          </div>
        ))}
      </div>
    )}
  </section>
)}

{activePage === 'Video Editor' && (
  <section className="space-y-6">
    <div>
      <p className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
        GATEWAYHILL STUDIO
      </p>
      <h1 className="mt-2 text-3xl font-bold text-white">
        Video Editor
      </h1>

      <p className="mt-2 text-sm text-slate-400">
        Preview, trim and export your uploaded video.
      </p>
    </div>

    {editorVideo && (
      <div className="flex flex-col items-end gap-3">
        {deleteError && (
          <p className="text-sm text-red-400">{deleteError}</p>
        )}

        <button
          onClick={() => handleDeleteVideo(editorVideo)}
          disabled={deletingVideoId === editorVideo.id}
          className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {deletingVideoId === editorVideo.id
            ? 'Deleting...'
            : 'Delete Project'}
        </button>
      </div>
    )}

    {editorVideo ? (

      <>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            
<div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black p-2">
  <video
    ref={editorVideoRef}
    key={editorVideo.id}
    src={`${API_URL}/api/videos/${editorVideo.id}/stream`}
    controls
    playsInline
    onTimeUpdate={(event) =>
      setEditorPlayhead(event.currentTarget.currentTime)
    }
    className="max-h-[520px] w-full rounded-xl"
  />

  {editorCaptions.length > 0 && (() => {
    const activeCaption = editorCaptions.find(
      (caption) =>
        editorPlayhead >= caption.start &&
        editorPlayhead <= caption.end
    )

    const activeWord = activeCaption?.words?.find(
      (word) =>
        editorPlayhead >= word.start &&
        editorPlayhead <= word.end
    )

    return activeCaption ? (
      <div className="pointer-events-none absolute inset-x-4 bottom-16 flex justify-center">
        <div
          className="rounded-lg bg-black/75 px-4 py-2 text-center font-extrabold"
          style={{
            fontSize: `${editorCaptionFontSize}px`,
            color: editorCaptionColor,
          }}
        >
          {activeCaption.words?.length > 0 ? (
            <span>
              {activeCaption.words.map((word, index) => (
                <span
                  key={`${word.start}-${index}`}
                  style={{
                    color:
                      activeWord === word ? '#facc15' : editorCaptionColor,
                  }}
                >
                  {word.text}{' '}
                </span>
              ))}
            </span>
          ) : (
            activeCaption.text
          )}
        </div>
      </div>
    ) : null

     
   })()}

  {editorTextOverlays
    .filter(
      (overlay) =>
        editorPlayhead >= overlay.start &&
        editorPlayhead <= overlay.end
    )
    .map((overlay) => (
      <div
        key={overlay.id}
        className={`pointer-events-none absolute left-4 right-4 z-20 text-center font-extrabold ${
          overlay.position === 'top'
            ? 'top-8'
            : overlay.position === 'center'
              ? 'top-1/2 -translate-y-1/2'
              : 'bottom-32'
        }`}
        style={{
          fontSize: `${overlay.font_size}px`,
          color: overlay.color,
          textShadow: '2px 2px 5px #000000',
        }}
      >
        {overlay.text}
      </div>
    ))}
</div>

<div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h2 className="font-semibold text-white">Animated Captions</h2>
      <p className="mt-1 text-sm text-slate-400">
        Generate word-level captions and preview karaoke highlighting.
      </p>
    </div>

    <button
      onClick={handleEditorGenerateCaptions}
      disabled={editorCaptionsLoading}
      className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
    >
      {editorCaptionsLoading ? 'Generating...' : 'Generate Captions'}
    </button>
  </div>

  {editorCaptionError && (
    <p className="mt-3 text-sm text-red-400">{editorCaptionError}</p>
  )}

  {editorCaptions.length > 0 && (
    <>
      <p className="mt-3 text-sm text-emerald-400">
        {editorCaptions.length} caption segments generated.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-slate-300">
          Font size: {editorCaptionFontSize}px
          <input
            type="range"
            min="18"
            max="48"
            value={editorCaptionFontSize}
            onChange={(event) =>
              setEditorCaptionFontSize(Number(event.target.value))
            }
            className="mt-2 w-full"
          />
        </label>

        <label className="text-sm text-slate-300">
          Caption color
          <input
            type="color"
            value={editorCaptionColor}
            onChange={(event) => setEditorCaptionColor(event.target.value)}
            className="ml-3 h-8 w-12 cursor-pointer rounded"
          />
        </label>
      </div>
    </>
  )}
</div>

<div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
  <h2 className="font-semibold text-white">Custom Text Overlays</h2>
  <p className="mt-1 text-sm text-slate-400">
    Add your own timed text to the video.
  </p>

  <div className="mt-4 space-y-4">
    <label className="block text-sm text-slate-300">
      Overlay text
      <input
        type="text"
        value={newOverlayText}
        onChange={(event) => setNewOverlayText(event.target.value)}
        maxLength={300}
        placeholder="Enter your text..."
        className="mt-2 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white"
      />
    </label>

    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm text-slate-300">
        Start time (seconds)
        <input
          type="number"
          min="0"
          step="0.1"
          value={newOverlayStart}
          onChange={(event) => setNewOverlayStart(Number(event.target.value))}
          className="mt-2 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white"
        />
      </label>

      <label className="text-sm text-slate-300">
        End time (seconds)
        <input
          type="number"
          min="0"
          step="0.1"
          value={newOverlayEnd}
          onChange={(event) => setNewOverlayEnd(Number(event.target.value))}
          className="mt-2 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white"
        />
      </label>
    </div>

    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm text-slate-300">
        Font size: {newOverlayFontSize}px
        <input
          type="range"
          min="18"
          max="100"
          value={newOverlayFontSize}
          onChange={(event) => setNewOverlayFontSize(Number(event.target.value))}
          className="mt-2 w-full"
        />
      </label>

      <label className="text-sm text-slate-300">
        Text color
        <input
          type="color"
          value={newOverlayColor}
          onChange={(event) => setNewOverlayColor(event.target.value)}
          className="ml-3 mt-2 h-8 w-12 cursor-pointer rounded"
        />
      </label>
    </div>

    <label className="block text-sm text-slate-300">
      Position
      <select
        value={newOverlayPosition}
        onChange={(event) =>
          setNewOverlayPosition(event.target.value as 'top' | 'center' | 'bottom')
        }
        className="mt-2 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white"
      >
        <option value="top">Top</option>
        <option value="center">Center</option>
        <option value="bottom">Bottom</option>
      </select>
    </label>

    <button
      onClick={() => {
        if (
          !newOverlayText.trim() ||
          newOverlayStart < 0 ||
          newOverlayEnd <= newOverlayStart ||
          newOverlayEnd > (editorVideo?.duration_seconds ?? Infinity)
        ) {
          setEditorError('Enter valid overlay text and a valid time range.');
          return;
        }

        setEditorError('');
        setEditorTextOverlays((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            text: newOverlayText.trim(),
            start: newOverlayStart,
            end: newOverlayEnd,
            font_size: newOverlayFontSize,
            color: newOverlayColor,
            position: newOverlayPosition,
          },
        ]);
        setNewOverlayText('');
      }}
      className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
    >
      Add Text Overlay
    </button>
  </div>

  {editorTextOverlays.length > 0 && (
    <div className="mt-5 space-y-3">
      <h3 className="text-sm font-semibold text-white">
        Added overlays ({editorTextOverlays.length})
      </h3>

      {editorTextOverlays.map((overlay) => (
        <div
          key={overlay.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-slate-900 p-3"
        >
          <div>
            <p className="font-medium text-white">{overlay.text}</p>
            <p className="text-xs text-slate-400">
              {overlay.start}s â€“ {overlay.end}s Â· {overlay.position}
            </p>
          </div>

          <button
            onClick={() =>
              setEditorTextOverlays((previous) =>
                previous.filter((item) => item.id !== overlay.id)
              )
            }
            className="rounded-lg border border-red-500/30 px-3 py-1.5 text-sm text-red-300 hover:bg-red-500/10"
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  )}
</div>


            <div className="rounded-2xl border border-white/10 bg-[#101624] p-5">
              <h2 className="font-semibold text-white">Timeline Ã¢â‚¬â€ Trim</h2>
              <p className="mt-1 text-sm text-slate-400">
                Set the start and end points for your export.
              </p>



<div className="mt-6 rounded-xl border border-white/10 bg-[#0b1220] p-5">
  {(() => {
    const duration = editorVideo.duration_seconds ?? 0
    const startPercent = duration > 0 ? (editorStart / duration) * 100 : 0
    const endPercent = duration > 0 ? (editorEnd / duration) * 100 : 100
    const playheadPercent =
      duration > 0 ? (editorPlayhead / duration) * 100 : 0

    const handleTimelineMove = (
      event: React.PointerEvent<HTMLDivElement>
    ) => {
      if (!timelineDrag || duration <= 0) return

      const rect = event.currentTarget.getBoundingClientRect()
      const ratio = Math.max(
        0,
        Math.min(1, (event.clientX - rect.left) / rect.width)
      )
      const value = Math.round(ratio * duration * 10) / 10
      const minGap = Math.min(0.1, duration)

      if (timelineDrag === 'start') {
        setEditorStart(Math.min(value, Math.max(0, editorEnd - minGap)))
      } else if (timelineDrag === 'end') {
        setEditorEnd(Math.max(value, Math.min(duration, editorStart + minGap)))
      } else {
        setEditorPlayhead(value)

        if (editorVideoRef.current) {
          editorVideoRef.current.currentTime = value
        }
      }
    }

    const beginTimelineDrag = (
      event: React.PointerEvent<HTMLButtonElement>,
      handle: 'start' | 'end' | 'playhead'
    ) => {
      event.preventDefault()
      setTimelineDrag(handle)
      event.currentTarget.parentElement?.setPointerCapture(event.pointerId)
    }

    return (
      <>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold text-white">Visual Timeline</h3>
          <span className="text-xs text-cyan-300">
            {editorPlayhead.toFixed(1)}s / {duration.toFixed(1)}s
          </span>
        </div>

        <div className="mb-2 flex justify-between text-xs text-slate-400">
          <span>00:00</span>
          <span>{duration.toFixed(1)}s</span>
        </div>

        <div
          className="relative h-12 touch-none select-none"
          onPointerMove={handleTimelineMove}
          onPointerUp={() => setTimelineDrag(null)}
          onPointerCancel={() => setTimelineDrag(null)}
          onLostPointerCapture={() => setTimelineDrag(null)}
        >

          {/* Video thumbnail previews */}
{editorThumbnails.map((thumbnail, index) => (
  <img
    key={index}
    src={thumbnail}
    alt={`Video frame ${index + 1}`}
    draggable={false}
    className="absolute top-1/2 h-8 -translate-y-1/2 object-cover opacity-80"
    style={{
      left: `${(index / editorThumbnails.length) * 100}%`,
      width: `${100 / editorThumbnails.length}%`,
    }}
  />
))}
          {/* Timeline background */}
          <div className="absolute left-0 right-0 top-1/2 h-4 -translate-y-1/2 rounded-full bg-slate-700/30" />

          {/* Selected video section */}
          <div
            className="absolute top-1/2 h-4 -translate-y-1/2 rounded-sm bg-cyan-500/60"
            style={{
              left: `${startPercent}%`,
              width: `${Math.max(0, endPercent - startPercent)}%`,
            }}
          />

          {/* Start handle */}
          <button
            type="button"
            aria-label="Drag trim start"
            title="Drag trim start"
            onPointerDown={(event) => beginTimelineDrag(event, 'start')}
            className="absolute top-1/2 z-20 h-9 w-4 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none rounded-md border-2 border-white bg-cyan-400 shadow-lg"
            style={{ left: `${startPercent}%` }}
          />

          {/* End handle */}
          <button
            type="button"
            aria-label="Drag trim end"
            title="Drag trim end"
            onPointerDown={(event) => beginTimelineDrag(event, 'end')}
            className="absolute top-1/2 z-20 h-9 w-4 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none rounded-md border-2 border-white bg-cyan-400 shadow-lg"
            style={{ left: `${endPercent}%` }}
          />

          {/* Playhead */}
          <button
            type="button"
            aria-label="Drag playhead"
            title="Drag playhead"
            onPointerDown={(event) => beginTimelineDrag(event, 'playhead')}
            className="absolute top-0 z-30 h-12 w-1 -translate-x-1/2 cursor-ew-resize touch-none rounded-full bg-violet-400 shadow-lg"
            style={{ left: `${playheadPercent}%` }}
          />
        </div>

        {/* Audio waveform */}
        <div className="relative mt-3 h-14 overflow-hidden rounded-lg border border-violet-500/20 bg-violet-950/20">
          {waveformLoading ? (
            <div className="flex h-full items-center justify-center text-xs text-violet-300">
              Generating audio waveform...
            </div>
          ) : editorWaveform.length > 0 ? (
            <div className="flex h-full items-center justify-around gap-px px-1">
              {editorWaveform.map((peak, index) => (
                <div
                  key={index}
                  className="flex-1 rounded-full bg-violet-400"
                  style={{
                    height: `${Math.max(5, peak * 100)}%`,
                    opacity:
                      index / editorWaveform.length <= playheadPercent / 100
                        ? 1
                        : 0.55,
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-500">
              No audio waveform available
            </div>
          )}
        </div>


        <div className="mt-2 flex flex-wrap justify-between gap-3 text-xs">
          <span className="text-cyan-300">
            Start: {editorStart.toFixed(1)}s
          </span>
          <span className="text-violet-300">
            Playhead: {editorPlayhead.toFixed(1)}s
          </span>
          <span className="text-cyan-300">
            End: {editorEnd.toFixed(1)}s
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between rounded-lg bg-white/5 p-3">
          <span className="text-sm text-slate-400">Selected section</span>
          <span className="font-semibold text-cyan-300">
            {(editorEnd - editorStart).toFixed(1)} seconds
          </span>
        </div>
      </>
    )
  })()}
</div>

{/* Audio waveform */}
<div className="relative mt-3 h-14 overflow-hidden rounded-lg border border-violet-500/20 bg-violet-950/20">
  {waveformLoading ? (
    <div className="flex h-full items-center justify-center text-xs text-violet-300">
      Generating audio waveform...
    </div>
  ) : editorWaveform.length > 0 ? (
    <div className="flex h-full items-center justify-around gap-px px-1">
      {editorWaveform.map((peak, index) => (
        <div
          key={index}
          className="flex-1 rounded-full bg-violet-400"
          style={{
            height: `${Math.max(5, peak * 100)}%`,
            opacity: 0.7,
          }}
        />
      ))}
    </div>
  ) : (
    <div className="flex h-full items-center justify-center text-xs text-slate-500">
      No audio waveform available
    </div>
  )}
</div>



              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="text-sm text-slate-300">
                  Start time (seconds)
                  <input
                    type="number"
                    min="0"
                    max={editorVideo.duration_seconds ?? 0}
                    step="0.1"
                    value={editorStart}
                    onChange={(event) => {
                      const value = Number(event.target.value)
                      if (Number.isFinite(value)) {
                        setEditorStart(Math.max(0, Math.min(value, editorEnd)))
                      }
                    }}
                    className="mt-2 w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white"
                  />
                </label>

                <label className="text-sm text-slate-300">
                  End time (seconds)
                  <input
                    type="number"
                    min={editorStart}
                    max={editorVideo.duration_seconds ?? 0}
                    step="0.1"
                    value={editorEnd}
                    onChange={(event) => {
                      const value = Number(event.target.value)
                      const duration = editorVideo.duration_seconds ?? 0
                      if (Number.isFinite(value)) {
                        setEditorEnd(Math.max(editorStart, Math.min(value, duration)))
                      }
                    }}
                    className="mt-2 w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white"
                  />
                </label>
              </div>
              <div className="mt-5 rounded-xl border border-violet-400/20 bg-violet-500/5 p-4">
  <h3 className="font-semibold text-white">Remove unwanted section</h3>

  <p className="mt-1 text-sm text-slate-400">
    Move the playhead to mark the beginning and end of the section you want to remove.
  </p>

  <div className="mt-3 flex flex-wrap gap-3">
    <button
      onClick={() => {
        if (editorPlayhead < editorStart || editorPlayhead >= editorEnd) {
          setEditorError('Move the playhead inside the selected video range.')
          return
        }
        setEditorCutStart(editorPlayhead)
        setEditorCutEnd(null)
        setEditorError('')
      }}
      className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
    >
      Mark Cut Start
    </button>

    <button
      onClick={() => {
        if (editorCutStart === null) {
          setEditorError('Mark the cut start first.')
          return
        }
        if (editorPlayhead <= editorCutStart || editorPlayhead > editorEnd) {
          setEditorError('Cut end must be after cut start and inside the selected range.')
          return
        }
        setEditorCutEnd(editorPlayhead)
        setEditorError('')
      }}
      disabled={editorCutStart === null}
      className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
    >
      Mark Cut End
    </button>

    <button
      onClick={() => {
        setEditorCutStart(null)
        setEditorCutEnd(null)
        setEditorError('')
      }}
      disabled={editorCutStart === null && editorCutEnd === null}
      className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
    >
      Clear Cut
    </button>
  </div>

  {editorCutStart !== null && (
    <div className="mt-3 text-sm text-slate-300">
      <p>Cut start: {editorCutStart.toFixed(1)}s</p>
      <p>
        Cut end: {editorCutEnd !== null ? `${editorCutEnd.toFixed(1)}s` : 'Not marked yet'}
      </p>
      {editorCutEnd !== null && (
        <p className="mt-1 font-semibold text-violet-300">
          Removing {(editorCutEnd - editorCutStart).toFixed(1)} seconds
        </p>
      )}
    </div>
  )}
</div>

              <div className="mt-5 rounded-xl bg-cyan-500/10 p-4">
                <p className="text-sm text-slate-400">Selected duration</p>
                <p className="mt-1 text-2xl font-bold text-cyan-300">
                  {Math.max(0, editorEnd - editorStart).toFixed(1)} seconds
                </p>
              </div>

              <button
                onClick={handleEditorExport}
                disabled={
  editorGenerating ||
  editorEnd <= editorStart ||
  (editorCutStart !== null &&
    (editorCutEnd === null ||
      editorCutEnd <= editorCutStart ||
      editorCutStart < editorStart ||
      editorCutEnd > editorEnd)) ||
  (editorCutStart === null && editorCutEnd !== null)
}
                className="mt-5 flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {editorGenerating ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Upload size={17} />
                )}
                {editorGenerating ? 'Exporting...' : 'Export Edited Video'}
              </button>

              {editorError && (
                <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
                  {editorError}
                </p>
              )}
            </div>
          </div>

          <aside className="h-fit rounded-2xl border border-white/10 bg-[#101624] p-5">
            <h2 className="font-semibold text-white">Video properties</h2>
            <p className="mt-4 break-words text-sm text-slate-300">
              {editorVideo.original_filename}
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <p className="text-slate-400">
                Duration: <span className="text-white">
                  {editorVideo.duration_seconds ?? 'N/A'} seconds
                </span>
              </p>
              <p className="text-slate-400">
                Resolution: <span className="text-white">
                  {editorVideo.resolution ?? 'N/A'}
                </span>
              </p>
              <p className="text-slate-400">
                Format: <span className="text-white">
                  {editorVideo.format ?? 'N/A'}
                </span>
              </p>
            </div>

            <button
              onClick={() => {
                setEditorVideo(null)
                setEditorExport(null)
                setEditorError('')
              }}
              className="mt-6 w-full rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Close Editor
            </button>
          </aside>
        </div>

        {editorExport && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
            <h2 className="font-semibold text-emerald-300">
              Export completed successfully!
            </h2>
            <video
              key={editorExport.id}
              src={`${API_URL}/api/clips/${editorExport.id}/stream`}
              controls
              playsInline
              className="mt-5 max-h-[400px] w-full rounded-xl bg-black"
            />
            <a
              href={`${API_URL}/api/clips/${editorExport.id}/download`}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              <Upload size={17} />
              Download Edited Video
            </a>
          </div>
        )}
      </>
    ) : (
      <div className="rounded-2xl border border-white/10 bg-[#101624] p-8 text-center">
        <Video size={36} className="mx-auto text-cyan-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          No video selected
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Open a video from My Projects to start editing.
        </p>
        <button
          onClick={() => setActivePage('My Projects')}
          className="mt-5 rounded-lg bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-500"
        >
          Browse My Projects
        </button>
      </div>
    )}
  </section>
)}
{activePage === 'Photo Editor' && (
  <section className="rounded-2xl border border-white/10 bg-[#101624] p-6">
    <h2 className="text-2xl font-bold">Photo Editor</h2>
    <p className="mt-2 text-slate-400">
      Upload and edit your photos.
    </p>

    <input
      ref={photoInputRef}
      type="file"
      accept="image/png,image/jpeg,image/webp"
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (photoPreview) {
          URL.revokeObjectURL(photoPreview)
        }

        setPhotoFile(file)
        setCroppedPhoto('')
setResizedPhoto('')
setEnhancedPhoto('')
setTransformedPhoto('')
setFilteredPhoto('')
setPhotoHistory([])
setPhotoHistoryIndex(-1)
setPhotoRotation(0)
setFlipHorizontal(false)
setFlipVertical(false)

const imageUrl = URL.createObjectURL(file)
setPhotoPreview(imageUrl)

const image = new window.Image()
image.onload = () => {
  const width = image.naturalWidth
  const height = image.naturalHeight

  setPhotoDimensions({ width, height })
  setCropX(0)
  setCropY(0)
  setCropWidth(width)
  setCropHeight(height)
  setCroppedPhoto('')
}
image.src = imageUrl
      }}
    />

    <button
      onClick={() => photoInputRef.current?.click()}
      className="mt-6 flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-violet-500/40 p-10 text-center hover:bg-white/5"
    >
      <Upload size={32} className="text-violet-400" />
      <span className="mt-3 font-semibold">
        Upload Photo
      </span>
      <span className="mt-1 text-sm text-slate-400">
        JPG, PNG or WEBP
      </span>
    </button>

    {photoPreview && (
      <div className="mt-6">
        <img
          src={
  photoHistoryIndex >= 0
    ? photoHistory[photoHistoryIndex]
    : filteredPhoto ||
      transformedPhoto ||
      enhancedPhoto ||
      resizedPhoto ||
      croppedPhoto ||
      photoPreview
}
          alt="Photo preview"
          className="max-h-[500px] w-full rounded-xl object-contain"
        />

        <div className="mt-8 rounded-xl border border-white/10 bg-[#080b14] p-5">
  <h3 className="mb-4 text-lg font-semibold">
    Before / After Comparison
  </h3>

  <div className="relative mx-auto max-w-2xl overflow-hidden rounded-xl">
    <img
      src={photoPreview}
      alt="Original photo"
      className="block max-h-[500px] w-full object-contain"
    />

    <img
      src={
        photoHistoryIndex >= 0
          ? photoHistory[photoHistoryIndex]
          : filteredPhoto ||
            transformedPhoto ||
            enhancedPhoto ||
            resizedPhoto ||
            croppedPhoto ||
            photoPreview
      }
      alt="Edited photo comparison"
      className="absolute inset-0 h-full w-full object-contain"
      style={{
        clipPath: `inset(0 ${100 - photoComparePosition}% 0 0)`,
      }}
    />

    <span className="absolute left-3 top-3 rounded bg-black/70 px-3 py-1 text-sm">
      After
    </span>

    <span className="absolute right-3 top-3 rounded bg-black/70 px-3 py-1 text-sm">
      Before
    </span>
  </div>

  <label className="mt-5 block text-sm text-slate-300">
    Comparison: {photoComparePosition}%

    <input
      type="range"
      min="0"
      max="100"
      value={photoComparePosition}
      onChange={(e) => setPhotoComparePosition(Number(e.target.value))}
      className="mt-3 w-full accent-violet-500"
    />
  </label>
</div>
        <div className="mt-3 space-y-1 text-sm text-slate-400">
  <p>{photoFile?.name}</p>
  <p>File size: {photoFile ? (photoFile.size / 1024 / 1024).toFixed(2) : 0} MB</p>
  <p>
    Format: {photoFile?.type}
  </p>
</div>
{photoDimensions && (
  <p>
    Dimensions: {photoDimensions.width} Ã— {photoDimensions.height} px
  </p>
)}

{photoDimensions && (
  <div className="mt-6 grid grid-cols-2 gap-4">
    <label className="text-sm text-slate-300">
      Crop X
      <input
        type="number"
        min="0"
        max={photoDimensions.width - cropWidth}
        value={cropX}
        onChange={(e) => {
          const x = Math.max(0, Math.min(
            Number(e.target.value),
            photoDimensions.width - 1
          ))
          setCropX(x)
          setCropWidth(Math.min(cropWidth, photoDimensions.width - x))
        }}
        className="mt-2 w-full rounded-lg border border-white/10 bg-[#080b14] p-2"
      />
    </label>

    <label className="text-sm text-slate-300">
      Crop Y
      <input
        type="number"
        min="0"
        max={photoDimensions.height - cropHeight}
        value={cropY}
        onChange={(e) => {
          const y = Math.max(0, Math.min(
            Number(e.target.value),
            photoDimensions.height - 1
          ))
          setCropY(y)
          setCropHeight(Math.min(cropHeight, photoDimensions.height - y))
        }}
        className="mt-2 w-full rounded-lg border border-white/10 bg-[#080b14] p-2"
      />
    </label>

    <label className="text-sm text-slate-300">
      Crop Width
      <input
        type="number"
        min="1"
        max={photoDimensions.width - cropX}
        value={cropWidth}
        onChange={(e) => setCropWidth(
          Math.max(1, Math.min(Number(e.target.value), photoDimensions.width - cropX))
        )}
        className="mt-2 w-full rounded-lg border border-white/10 bg-[#080b14] p-2"
      />
    </label>

    <label className="text-sm text-slate-300">
      Crop Height
      <input
        type="number"
        min="1"
        max={photoDimensions.height - cropY}
        value={cropHeight}
        onChange={(e) => setCropHeight(
          Math.max(1, Math.min(Number(e.target.value), photoDimensions.height - cropY))
        )}
        className="mt-2 w-full rounded-lg border border-white/10 bg-[#080b14] p-2"
      />
    </label>
  </div>
)}

<div className="mt-5 flex flex-wrap gap-3">
  <button
    onClick={handleCropPhoto}
    disabled={!photoPreview || cropWidth <= 0 || cropHeight <= 0}
    className="rounded-lg bg-violet-600 px-5 py-3 font-semibold hover:bg-violet-500 disabled:opacity-50"
  >
    Apply Crop
  </button>

  <button
    onClick={() => {
      if (!photoDimensions) return
      setCropX(0)
      setCropY(0)
      setCropWidth(photoDimensions.width)
      setCropHeight(photoDimensions.height)
      setCroppedPhoto('')
    }}
    disabled={!photoDimensions}
    className="rounded-lg border border-white/10 px-5 py-3 font-semibold hover:bg-white/5"
  >
    Reset Crop
  </button>
</div>
{croppedPhoto && (
  <div className="mt-6">
    <h3 className="mb-3 text-lg font-semibold">Cropped Photo</h3>

    <img
      src={croppedPhoto}
      alt="Cropped photo"
      className="max-h-[500px] w-full rounded-xl object-contain"
    />

    <a
      href={croppedPhoto}
      download="gatewayhill-cropped-photo.png"
      className="mt-4 inline-flex rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-500"
    >
      Download Cropped Photo
    </a>
  </div>
)}

<div className="mt-8 rounded-xl border border-white/10 bg-[#080b14] p-5">
  <h3 className="text-lg font-semibold">Resize Photo</h3>

  <label className="mt-4 flex items-center gap-2 text-sm text-slate-300">
    <input
      type="checkbox"
      checked={maintainAspectRatio}
      onChange={(e) => setMaintainAspectRatio(e.target.checked)}
    />
    Maintain aspect ratio
  </label>

  <div className="mt-4 grid grid-cols-2 gap-4">
    <label className="text-sm text-slate-300">
      Width (px)
      <input
        type="number"
        min="1"
        max="4096"
        value={resizeWidth}
        onChange={(e) => {
          const width = Math.max(1, Math.min(4096, Number(e.target.value)))
          setResizeWidth(width)

          if (maintainAspectRatio) {
            const sourceWidth = croppedPhoto ? cropWidth : photoDimensions?.width
            const sourceHeight = croppedPhoto ? cropHeight : photoDimensions?.height

            if (sourceWidth && sourceHeight) {
              setResizeHeight(Math.max(1, Math.round(width * sourceHeight / sourceWidth)))
            }
          }
        }}
        className="mt-2 w-full rounded-lg border border-white/10 bg-[#101624] p-2"
      />
    </label>

    <label className="text-sm text-slate-300">
      Height (px)
      <input
        type="number"
        min="1"
        max="4096"
        value={resizeHeight}
        onChange={(e) => {
          const height = Math.max(1, Math.min(4096, Number(e.target.value)))
          setResizeHeight(height)

          if (maintainAspectRatio) {
            const sourceWidth = croppedPhoto ? cropWidth : photoDimensions?.width
            const sourceHeight = croppedPhoto ? cropHeight : photoDimensions?.height

            if (sourceWidth && sourceHeight) {
              setResizeWidth(Math.max(1, Math.round(height * sourceWidth / sourceHeight)))
            }
          }
        }}
        className="mt-2 w-full rounded-lg border border-white/10 bg-[#101624] p-2"
      />
    </label>
  </div>

  <button
    onClick={handleResizePhoto}
    disabled={!photoPreview || resizeWidth < 1 || resizeHeight < 1 || resizeWidth > 4096 || resizeHeight > 4096}
    className="mt-5 rounded-lg bg-violet-600 px-5 py-3 font-semibold hover:bg-violet-500 disabled:opacity-50"
  >
    Resize Photo
  </button>
</div>

{resizedPhoto && (
  <div className="mt-6">
    <h3 className="mb-3 text-lg font-semibold">Resized Photo</h3>

    <img
      src={resizedPhoto}
      alt="Resized photo"
      className="max-h-[500px] w-full rounded-xl object-contain"
    />

    <p className="mt-2 text-sm text-slate-400">
      Output: {resizeWidth} Ã— {resizeHeight} px
    </p>

    <a
      href={resizedPhoto}
      download="gatewayhill-resized-photo.png"
      className="mt-4 inline-flex rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-500"
    >
      Download Resized Photo
    </a>
  </div>
)}
<div className="mt-8 rounded-xl border border-white/10 bg-[#080b14] p-5">
  <h3 className="text-lg font-semibold">Photo Adjustments</h3>

  <div className="mt-5 space-y-5">
    <label className="block text-sm text-slate-300">
      Brightness: {brightness}%
      <input
        type="range"
        min="0"
        max="200"
        value={brightness}
        onChange={(e) => setBrightness(Number(e.target.value))}
        className="mt-2 w-full accent-violet-500"
      />
    </label>

    <label className="block text-sm text-slate-300">
      Contrast: {contrast}%
      <input
        type="range"
        min="0"
        max="200"
        value={contrast}
        onChange={(e) => setContrast(Number(e.target.value))}
        className="mt-2 w-full accent-violet-500"
      />
    </label>

    <label className="block text-sm text-slate-300">
      Saturation: {saturation}%
      <input
        type="range"
        min="0"
        max="200"
        value={saturation}
        onChange={(e) => setSaturation(Number(e.target.value))}
        className="mt-2 w-full accent-violet-500"
      />
    </label>
  </div>

  <div className="mt-5 flex flex-wrap gap-3">
    <button
      onClick={handleEnhancePhoto}
      className="rounded-lg bg-violet-600 px-5 py-3 font-semibold hover:bg-violet-500"
    >
      Apply Adjustments
    </button>
    <button
  onClick={handleAutoEnhancePhoto}
  disabled={!photoPreview}
  className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold hover:bg-emerald-500 disabled:opacity-40"
>
  ✨ Auto Enhance
</button>
<button
  onClick={handleRemovePhotoBackground}
  disabled={!photoPreview || backgroundRemovalLoading}
  className="rounded-lg bg-fuchsia-600 px-5 py-3 font-semibold hover:bg-fuchsia-500 disabled:opacity-40"
>
  {backgroundRemovalLoading
    ? 'Removing Background...'
    : '✂️ Remove Background'}
</button>
    <button
      onClick={() => {
        setBrightness(100)
        setContrast(100)
        setSaturation(100)
        setEnhancedPhoto('')
      }}
      className="rounded-lg border border-white/10 px-5 py-3 font-semibold hover:bg-white/5"
    >
      Reset Adjustments
    </button>
  </div>
</div>
{backgroundRemovalError && (
  <p className="mt-4 rounded-lg bg-red-500/10 p-4 text-sm text-red-400">
    {backgroundRemovalError}
  </p>
)}

{backgroundRemovedPhoto && (
  <div className="mt-8 rounded-xl border border-white/10 bg-[#080b14] p-5">
    <h3 className="mb-4 text-lg font-semibold">
      Background Removed
    </h3>

    <div
      className="rounded-xl p-4"
      style={{
        backgroundImage:
          'linear-gradient(45deg, #d1d5db 25%, transparent 25%), linear-gradient(-45deg, #d1d5db 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d1d5db 75%), linear-gradient(-45deg, transparent 75%, #d1d5db 75%)',
        backgroundSize: '20px 20px',
        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
        backgroundColor: '#ffffff',
      }}
    >
      <img
        src={backgroundRemovedPhoto}
        alt="Photo with background removed"
        className="mx-auto max-h-[500px] w-full object-contain"
      />
    </div>

    <a
      href={backgroundRemovedPhoto}
      download="gatewayhill-background-removed.png"
      className="mt-5 inline-flex rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-500"
    >
      Download Transparent PNG
    </a>
  </div>
)}

<div className="mt-8 rounded-xl border border-white/10 bg-[#080b14] p-5">
    <div className="mb-6 flex flex-wrap gap-3">
    <button
      onClick={handleUndoPhoto}
      disabled={photoHistoryIndex <= 0}
      className="rounded-lg border border-white/10 px-5 py-3 font-semibold hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
    >
      Undo
    </button>

    <button
      onClick={handleRedoPhoto}
      disabled={photoHistoryIndex >= photoHistory.length - 1}
      className="rounded-lg border border-white/10 px-5 py-3 font-semibold hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
    >
      Redo
    </button>
    <button
  onClick={() => {
    if (window.confirm('Reset all photo edits?')) {
      handleResetAllPhotoEdits()
    }
  }}
  disabled={!photoPreview}
  className="rounded-lg bg-red-600 px-5 py-3 font-semibold hover:bg-red-500 disabled:opacity-40"
>
  Reset All
</button>
  </div>
  
  
  <h3 className="text-lg font-semibold">Rotate and Flip</h3>

  <p className="mt-2 text-sm text-slate-400">
    Rotate your photo or flip it horizontally and vertically.
  </p>

  <div className="mt-5 flex flex-wrap gap-3">
    <button
      onClick={() => {
        setPhotoRotation((current) => (current - 90 + 360) % 360)
        setTransformedPhoto('')
      }}
      className="rounded-lg border border-white/10 px-5 py-3 hover:bg-white/5"
    >
      Rotate Left 90°
    </button>

    <button
      onClick={() => {
        setPhotoRotation((current) => (current + 90) % 360)
        setTransformedPhoto('')
      }}
      className="rounded-lg border border-white/10 px-5 py-3 hover:bg-white/5"
    >
      Rotate Right 90°
    </button>

    <button
      onClick={() => {
        setFlipHorizontal((current) => !current)
        setTransformedPhoto('')
      }}
      className="rounded-lg border border-white/10 px-5 py-3 hover:bg-white/5"
    >
      Flip Horizontal
    </button>

    <button
      onClick={() => {
        setFlipVertical((current) => !current)
        setTransformedPhoto('')
      }}
      className="rounded-lg border border-white/10 px-5 py-3 hover:bg-white/5"
    >
      Flip Vertical
    </button>
  </div>

  <p className="mt-4 text-sm text-slate-300">
    Rotation: {photoRotation}°
  </p>

  <div className="mt-5 flex flex-wrap gap-3">
    <button
      onClick={handleTransformPhoto}
      className="rounded-lg bg-violet-600 px-5 py-3 font-semibold hover:bg-violet-500"
    >
      Apply Transform
    </button>

    <button
      onClick={() => {
        setPhotoRotation(0)
        setFlipHorizontal(false)
        setFlipVertical(false)
        setTransformedPhoto('')
      }}
      className="rounded-lg border border-white/10 px-5 py-3 font-semibold hover:bg-white/5"
    >
      Reset Transform
    </button>
  </div>
</div>

{transformedPhoto && (
  <div className="mt-6">
    <h3 className="mb-3 text-lg font-semibold">Transformed Photo</h3>

    <img
      src={transformedPhoto}
      alt="Rotated or flipped photo"
      className="max-h-[500px] w-full rounded-xl object-contain"
    />

    <a
      href={transformedPhoto}
      download="gatewayhill-transformed-photo.png"
      className="mt-4 inline-flex rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-500"
    >
      Download Transformed Photo
    </a>
  </div>
)}
<div className="mt-8 rounded-xl border border-white/10 bg-[#080b14] p-5">
  <h3 className="text-lg font-semibold">Image Filters</h3>

  <p className="mt-2 text-sm text-slate-400">
    Choose a filter to change your photo's appearance.
  </p>

  <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
    {[
      { label: 'Original', value: 'none' },
      { label: 'Grayscale', value: 'grayscale' },
      { label: 'Sepia', value: 'sepia' },
      { label: 'Vintage', value: 'vintage' },
      { label: 'Blur', value: 'blur' },
      { label: 'Warm', value: 'warm' },
      { label: 'Cool', value: 'cool' },
      { label: 'Instagram', value: 'instagram' },
{ label: 'Portrait', value: 'portrait' },
{ label: 'Cinematic', value: 'cinematic' },
{ label: 'Bright', value: 'bright' },
{ label: 'Black & White', value: 'blackwhite' },
    ].map((filter) => (
      <button
        key={filter.value}
        onClick={() => {
  setPhotoFilter(filter.value)
  handleApplyPhotoFilter(filter.value)
}}
        className={`rounded-lg border px-4 py-3 text-sm font-semibold ${
          photoFilter === filter.value
            ? 'border-violet-500 bg-violet-600/20 text-violet-300'
            : 'border-white/10 hover:bg-white/5'
        }`}
      >
        {filter.label}
      </button>
    ))}
  </div>

  <div className="mt-5 flex flex-wrap gap-3">
    <button
      onClick={() => handleApplyPhotoFilter()}
      className="rounded-lg bg-violet-600 px-5 py-3 font-semibold hover:bg-violet-500"
    >
      Apply Filter
    </button>

    <button
      onClick={() => {
        setPhotoFilter('none')
        setFilteredPhoto('')
      }}
      className="rounded-lg border border-white/10 px-5 py-3 font-semibold hover:bg-white/5"
    >
      Reset Filter
    </button>
  </div>
</div>

{filteredPhoto && (
  <div className="mt-6">
    <h3 className="mb-3 text-lg font-semibold">Filtered Photo</h3>

    <img
      src={filteredPhoto}
      alt="Filtered photo"
      className="max-h-[500px] w-full rounded-xl object-contain"
    />

    <a
      href={filteredPhoto}
      download="gatewayhill-filtered-photo.png"
      className="mt-4 inline-flex rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-500"
    >
      Download Filtered Photo
    </a>
  </div>
)}

{enhancedPhoto && (
  <div className="mt-6">
    <h3 className="mb-3 text-lg font-semibold">Enhanced Photo</h3>

    <img
      src={enhancedPhoto}
      alt="Enhanced photo"
      className="max-h-[500px] w-full rounded-xl object-contain"
    />

    <a
      href={enhancedPhoto}
      download="gatewayhill-enhanced-photo.png"
      className="mt-4 inline-flex rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-500"
    >
      Download Enhanced Photo
    </a>
  </div>
)}
      </div>
    )}
  </section>
)}


{activePage === 'Collage Maker' && (
  <section className="rounded-2xl border border-white/10 bg-[#101624] p-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="text-2xl font-bold">Collage Maker</h2>
        <p className="mt-2 text-slate-400">
          Combine your photos into beautiful creative collages.
        </p>
      </div>

      <button
        onClick={() => collageInputRef.current?.click()}
        className="rounded-lg bg-violet-600 px-5 py-3 font-semibold hover:bg-violet-500"
      >
        <Upload size={18} className="mr-2 inline" />
        Add Photos
      </button>

      <input
        ref={collageInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files || []).slice(0, 9)
          setCollageFiles(files)
          setCollagePreviews(files.map((file) => URL.createObjectURL(file)))
          setCollageOutput('')
          event.target.value = ''
        }}
      />
    </div>

    <div className="mt-6 grid gap-5 md:grid-cols-3">
      <div>
        <label className="mb-2 block text-sm text-slate-300">Layout</label>
        <select
          value={collageLayout}
          onChange={(event) => setCollageLayout(event.target.value)}
          className="w-full rounded-lg border border-white/10 bg-[#1b2435] p-3 text-white"
        >
          <option value="grid">Grid</option>
          <option value="horizontal">Horizontal</option>
          <option value="vertical">Vertical</option>
        </select>
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Spacing: {collageSpacing}px
        </label>
        <input
          type="range"
          min="0"
          max="40"
          value={collageSpacing}
          onChange={(event) => setCollageSpacing(Number(event.target.value))}
          className="w-full accent-violet-500"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Background Color
        </label>
        <input
          type="color"
          value={collageBackground}
          onChange={(event) => setCollageBackground(event.target.value)}
          className="h-11 w-full cursor-pointer rounded-lg bg-[#1b2435] p-1"
        />
      </div>
    </div>

    <div className="mt-6 rounded-xl border border-dashed border-white/20 p-5">
      {collagePreviews.length === 0 ? (
        <div className="py-12 text-center text-slate-400">
          <Image size={42} className="mx-auto mb-3 text-violet-400" />
          <p>Select at least 2 photos to create a collage.</p>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-300">
            {collageFiles.length} photos selected
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {collagePreviews.map((preview, index) => (
              <img
                key={preview}
                src={preview}
                alt={`Collage photo ${index + 1}`}
                className="h-36 w-full rounded-lg object-cover"
              />
            ))}
          </div>
        </>
      )}
    </div>

    <button
      onClick={handleCreateCollage}
      disabled={collagePreviews.length < 2}
      className="mt-6 rounded-lg bg-violet-600 px-6 py-3 font-semibold hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <WandSparkles size={18} className="mr-2 inline" />
      Create Collage
    </button>

    {collageOutput && (
      <div className="mt-8">
        <h3 className="mb-4 text-lg font-semibold">Your Collage</h3>
        <img
          src={collageOutput}
          alt="Generated photo collage"
          className="w-full rounded-xl border border-white/10"
        />
        <a
          href={collageOutput}
          download="gatewayhill-collage.png"
          className="mt-4 inline-block rounded-lg bg-emerald-600 px-5 py-3 font-semibold hover:bg-emerald-500"
        >
          Download Collage PNG
        </a>
      </div>
    )}
  </section>
)}



{activePage === 'AI AutoCut' && (
  <section className="space-y-6 rounded-2xl border border-white/10 bg-[#101624] p-6 md:p-8">
    <div className="flex items-center gap-3">
      <WandSparkles size={36} className="text-violet-400" />
      <div>
        <h2 className="text-2xl font-bold">AI AutoCut</h2>
        <p className="text-sm text-slate-400">
          Detect scene changes and create short video clips automatically.
        </p>
      </div>
    </div>

    <div className="rounded-xl border border-white/10 bg-[#1b2435] p-5">
      <label className="mb-2 block text-sm font-medium text-slate-300">
        Select an uploaded video
      </label>

      <select
        value={autocutVideoId}
        onChange={(event) => {
          setAutocutVideoId(event.target.value)
          setAutocutCandidates([])
          setAutocutSelected([])
          setAutocutExportedClips([])
          setAutocutError('')
        }}
        className="w-full rounded-lg border border-white/10 bg-[#101624] p-3 text-white"
      >
        <option value="">Choose a video</option>
        {videos.map((video) => (
          <option key={video.id} value={video.id}>
            {video.original_filename}
          </option>
        ))}
      </select>
<label className="mb-2 mt-4 block text-sm font-medium text-slate-300">
  Desired Clip Duration
</label>

<select
  value={autocutDuration}
  onChange={(event) => setAutocutDuration(Number(event.target.value))}
  className="w-full rounded-lg border border-white/10 bg-[#101624] p-3 text-white"
>
  <option value={15}>15 seconds</option>
  <option value={30}>30 seconds</option>
  <option value={60}>60 seconds</option>
</select>
      <button
        onClick={handleAnalyzeAutoCut}
        disabled={!autocutVideoId || autocutLoading}
        className="mt-4 rounded-lg bg-violet-600 px-5 py-3 font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {autocutLoading ? 'Analyzing video...' : 'Analyze Video'}
      </button>
    </div>

    {autocutLoading && (
      <p className="text-sm text-violet-300">
        Analyzing scene changes. This may take a few minutes.
      </p>
    )}

    {autocutError && (
      <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
        {autocutError}
      </p>
    )}

    {autocutCandidates.length > 0 && (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-white">
            Suggested Clips ({autocutCandidates.length})
          </h3>
          <span className="text-sm text-slate-400">
            {autocutSelected.length} selected
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {autocutCandidates.map((candidate, index) => (
            <label
              key={`${candidate.start_seconds}-${index}`}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
                autocutSelected.includes(index)
                  ? 'border-violet-500 bg-violet-500/10'
                  : 'border-white/10 bg-[#1b2435]'
              }`}
            >
              <input
                type="checkbox"
                checked={autocutSelected.includes(index)}
                onChange={(event) => {
                  setAutocutSelected((previous) =>
                    event.target.checked
                      ? [...previous, index]
                      : previous.filter((item) => item !== index),
                  )
                }}
                className="mt-1 accent-violet-500"
              />

              <div className="min-w-0">
                <p className="font-semibold text-white">
                  Clip {index + 1}
                </p>
                <p className="mt-1 text-sm text-slate-300">
                  {candidate.start_seconds.toFixed(2)}s –{' '}
                  {candidate.end_seconds.toFixed(2)}s
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Duration: {candidate.duration_seconds.toFixed(1)} seconds
                </p>
                <p className="mt-1 text-xs text-violet-300">
                  {candidate.label}
                </p>
              </div>
            </label>
          ))}
        </div>

        <button
          onClick={handleExportAutoCut}
          disabled={!autocutSelected.length || autocutExporting}
          className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {autocutExporting
            ? 'Exporting clips...'
            : `Export ${autocutSelected.length} Selected Clips`}
        </button>
      </div>
    )}

    {autocutExportedClips.length > 0 && (
      <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">
        <h3 className="text-lg font-semibold text-white">
          Exported Clips ({autocutExportedClips.length})
        </h3>

        {autocutExportedClips.map((clip) => (
          <div
            key={clip.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#1b2435] p-3"
          >
            <div>
              <p className="font-medium text-white">{clip.filename}</p>
              <p className="text-xs text-slate-400">
                {clip.duration_seconds?.toFixed(1)} seconds · {clip.status}
              </p>
            </div>

            <a
              href={`${API_URL}/api/clips/${clip.id}/download`}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
            >
              Download MP4
            </a>
          </div>
        ))}
      </div>
    )}

    <p className="text-xs text-slate-500">
      Current version uses FFmpeg scene-change detection to suggest clip
      intervals. It does not yet identify semantic highlights using an AI model.
    </p>
  </section>
)}

          </div>
        </main>
      </div>
    </div>
  )
}

export default App

