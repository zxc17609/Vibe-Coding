export type ItemType = 'TEXT' | 'FILE' | 'LINK' | 'CODE'

export interface Item {
  id: string
  topicId: string
  type: ItemType
  content?: string
  filename?: string
  filepath?: string
  filesize?: number
  mimetype?: string
  title?: string
  author: string
  pinned: boolean
  createdAt: string
}

export interface Topic {
  id: string
  name: string
  color: string
  jiraKey?: string
  jiraId?: string
  jiraStatus?: string
  jiraProject?: string
  jiraParentKey?: string
  jiraParentName?: string
  description?: string
  group?: string
  tags: string[]
  archived: boolean
  createdAt: string
  updatedAt: string
  items: Item[]
}
