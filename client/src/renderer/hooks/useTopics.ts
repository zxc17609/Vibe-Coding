import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import type { Topic } from '../types'

const BASE = 'http://localhost:4000'

export function useTopics() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)

  const fetchTopics = useCallback(async () => {
    try {
      const { data } = await axios.get<Topic[]>(`${BASE}/api/topics`)
      setTopics(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTopics()
  }, [fetchTopics])

  const createTopic = async (name: string, color: string, group?: string) => {
    const { data } = await axios.post<Topic>(`${BASE}/api/topics`, { name, color, group })
    setTopics((prev) => [data, ...prev])
    return data
  }

  const deleteTopic = async (id: string) => {
    await axios.delete(`${BASE}/api/topics/${id}`)
    setTopics((prev) => prev.filter((t) => t.id !== id))
  }

  const addItem = async (topicId: string, payload: FormData | { topicId: string; content: string; type: string; author?: string }) => {
    let data: any
    if (payload instanceof FormData) {
      const res = await axios.post(`${BASE}/api/items/file`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      data = res.data
    } else {
      const res = await axios.post(`${BASE}/api/items/text`, payload)
      data = res.data
    }
    setTopics((prev) =>
      prev.map((t) => t.id === topicId ? { ...t, items: [data, ...t.items] } : t)
    )
    return data
  }

  const deleteItem = async (itemId: string, topicId: string) => {
    await axios.delete(`${BASE}/api/items/${itemId}`)
    setTopics((prev) =>
      prev.map((t) => t.id === topicId ? { ...t, items: t.items.filter((i) => i.id !== itemId) } : t)
    )
  }

  const pinItem = async (itemId: string, topicId: string) => {
    const { data } = await axios.patch(`${BASE}/api/items/${itemId}/pin`)
    setTopics((prev) =>
      prev.map((t) => t.id === topicId ? { ...t, items: t.items.map((i) => i.id === itemId ? { ...i, pinned: data.pinned } : i) } : t)
    )
  }

  const titleItem = async (itemId: string, topicId: string, title: string) => {
    const { data } = await axios.patch(`${BASE}/api/items/${itemId}/title`, { title })
    setTopics((prev) =>
      prev.map((t) => t.id === topicId ? { ...t, items: t.items.map((i) => i.id === itemId ? { ...i, title: data.title } : i) } : t)
    )
  }

  const renameItem = async (itemId: string, topicId: string, filename: string) => {
    const { data } = await axios.patch(`${BASE}/api/items/${itemId}/rename`, { filename })
    setTopics((prev) =>
      prev.map((t) => t.id === topicId ? { ...t, items: t.items.map((i) => i.id === itemId ? { ...i, filename: data.filename } : i) } : t)
    )
  }

  const updateTopic = async (id: string, patch: { name?: string; tags?: string[]; group?: string }) => {
    const { data } = await axios.patch<Topic>(`${BASE}/api/topics/${id}`, patch)
    setTopics((prev) => prev.map((t) => t.id === id ? { ...t, ...data } : t))
  }

  const archiveTopic = async (id: string) => {
    await axios.patch(`${BASE}/api/topics/${id}/archive`)
    setTopics((prev) => prev.filter((t) => t.id !== id))
  }

  const restoreTopic = async (id: string) => {
    const { data } = await axios.patch<Topic>(`${BASE}/api/topics/${id}/restore`)
    setTopics((prev) => [data, ...prev])
  }

  const fetchArchived = async (): Promise<Topic[]> => {
    const { data } = await axios.get<Topic[]>(`${BASE}/api/topics?archived=true`)
    return data.filter((t) => t.archived)
  }

  const syncJira = async () => {
    setSyncing(true)
    try {
      await axios.post(`${BASE}/api/jira/sync`)
      await fetchTopics()
    } finally {
      setSyncing(false)
    }
  }

  return { topics, loading, syncing, fetchTopics, createTopic, deleteTopic, archiveTopic, restoreTopic, fetchArchived, updateTopic, addItem, deleteItem, pinItem, renameItem, titleItem, syncJira }
}
