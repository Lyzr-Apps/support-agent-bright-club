'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  MessageCircle,
  X,
  Send,
  Minimize2,
  ChevronLeft,
  Search,
  Plus,
  Trash2,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  Link as LinkIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Types
interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
  sources?: Source[]
  suggestions?: string[]
}

interface Source {
  title: string
  url: string
  snippet: string
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  lastMessageAt: Date
}

interface AgentResponse {
  answer: string
  sources?: Source[]
  follow_up_suggestions?: string[]
}

// Main Application Component
export default function HomePage() {
  const [isWidgetOpen, setIsWidgetOpen] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [unreadCount, setUnreadCount] = useState(1)
  const [feedback, setFeedback] = useState<{ [key: string]: 'up' | 'down' | null }>({})
  const [searchQuery, setSearchQuery] = useState('')
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const conversationIdRef = useRef<string>('')

  // Initialize conversation
  useEffect(() => {
    if (!currentConversation) {
      const newConvId = `conv-${Date.now()}`
      conversationIdRef.current = newConvId
      const welcomeMessage: Message = {
        id: `msg-${Date.now()}`,
        type: 'agent',
        content: "Hi! I'm here to help. Ask me anything about our company, products, or services.",
        timestamp: new Date(),
      }
      setMessages([welcomeMessage])
      setCurrentConversation({
        id: newConvId,
        title: 'New Conversation',
        messages: [welcomeMessage],
        createdAt: new Date(),
        lastMessageAt: new Date(),
      })
    }
  }, [currentConversation])

  // Auto-expand textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 100) + 'px'
    }
  }, [inputValue])

  // Scroll to bottom
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        setTimeout(() => {
          scrollElement.scrollTop = scrollElement.scrollHeight
        }, 0)
      }
    }
  }, [messages])

  // Handle widget open
  const handleOpenWidget = () => {
    setIsWidgetOpen(true)
    setUnreadCount(0)
  }

  // Handle send message
  const handleSendMessage = useCallback(async () => {
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      type: 'user',
      content: inputValue,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: '695ac4e9a45696ac999e1904',
          message: inputValue,
          conversation_id: conversationIdRef.current,
        }),
      })

      const data = await response.json()

      let agentContent = ''
      let sources: Source[] = []
      let suggestions: string[] = []

      if (data.success && data.response) {
        // Handle both structured JSON and text responses
        if (typeof data.response === 'object' && data.response.answer) {
          agentContent = data.response.answer
          sources = data.response.sources || []
          suggestions = data.response.follow_up_suggestions || []
        } else if (typeof data.response === 'string') {
          agentContent = data.response
        } else if (data.raw_response) {
          agentContent = data.raw_response
        } else {
          agentContent = JSON.stringify(data.response)
        }
      } else if (data.raw_response) {
        agentContent = data.raw_response
      } else {
        agentContent = 'Sorry, I encountered an error processing your request. Please try again.'
      }

      const agentMessage: Message = {
        id: `msg-${Date.now() + 1}`,
        type: 'agent',
        content: agentContent,
        timestamp: new Date(),
        sources,
        suggestions,
      }

      setMessages((prev) => [...prev, agentMessage])

      // Update current conversation
      if (currentConversation) {
        const updated = {
          ...currentConversation,
          messages: [...currentConversation.messages, userMessage, agentMessage],
          lastMessageAt: new Date(),
        }
        setCurrentConversation(updated)
        setConversations((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c))
        )
      }
    } catch (error) {
      console.error('Error calling agent:', error)
      const errorMessage: Message = {
        id: `msg-${Date.now() + 2}`,
        type: 'agent',
        content: 'Sorry, I encountered a connection error. Please try again.',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }, [inputValue, currentConversation])

  // Handle quick replies
  const handleQuickReply = (question: string) => {
    setInputValue(question)
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus()
      }
    }, 0)
  }

  // Handle new conversation
  const handleNewConversation = () => {
    const newConvId = `conv-${Date.now()}`
    conversationIdRef.current = newConvId
    const welcomeMessage: Message = {
      id: `msg-${Date.now()}`,
      type: 'agent',
      content: "Hi! I'm here to help. Ask me anything about our company, products, or services.",
      timestamp: new Date(),
    }
    setMessages([welcomeMessage])

    const newConversation: Conversation = {
      id: newConvId,
      title: 'New Conversation',
      messages: [welcomeMessage],
      createdAt: new Date(),
      lastMessageAt: new Date(),
    }

    if (currentConversation && messages.length > 1) {
      setConversations((prev) => [currentConversation, ...prev])
    }

    setCurrentConversation(newConversation)
    setShowHistory(false)
    setFeedback({})
  }

  // Handle clear chat
  const handleClearChat = () => {
    const welcomeMessage: Message = {
      id: `msg-${Date.now()}`,
      type: 'agent',
      content: "Hi! I'm here to help. Ask me anything about our company, products, or services.",
      timestamp: new Date(),
    }
    setMessages([welcomeMessage])
    setFeedback({})
  }

  // Handle load conversation
  const handleLoadConversation = (conv: Conversation) => {
    setCurrentConversation(conv)
    setMessages(conv.messages)
    conversationIdRef.current = conv.id
    setShowHistory(false)
  }

  // Filter conversations by search
  const filteredConversations = conversations.filter((conv) =>
    conv.messages.some(
      (msg) =>
        msg.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
  )

  const quickReplies = [
    'How do I reset my password?',
    'What are your pricing plans?',
    'How do I get started?',
    'Contact human support',
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Main Content */}
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle>Customer Support Widget Demo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Click the chat icon in the bottom-right corner to open the support widget.
            </p>
            <p className="text-sm text-gray-500">
              This is a full-featured Intercom-style customer support agent powered by AI.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Chat Widget - Floating Button */}
      {!isWidgetOpen && (
        <button
          onClick={handleOpenWidget}
          className={cn(
            'fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg',
            'bg-blue-600 hover:bg-blue-700 text-white',
            'flex items-center justify-center transition-all duration-300',
            'hover:scale-110 active:scale-95',
            'border-0 cursor-pointer'
          )}
          aria-label="Open chat"
          title="Chat with us"
        >
          <MessageCircle className="h-6 w-6" />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>
      )}

      {/* Chat Widget - Expanded Window */}
      {isWidgetOpen && (
        <div className="fixed bottom-6 right-6 w-[400px] h-[600px] bg-white rounded-lg shadow-2xl flex flex-col z-50 overflow-hidden border border-gray-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border-2 border-white">
                <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=Support" />
                <AvatarFallback>SA</AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-sm">Support Assistant</h3>
                <p className="text-xs text-blue-100 flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-green-300"></span>
                  Online
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsWidgetOpen(false)}
                className="p-1 hover:bg-blue-500 rounded transition-colors"
                aria-label="Minimize"
              >
                <Minimize2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setIsWidgetOpen(false)}
                className="p-1 hover:bg-blue-500 rounded transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {messages.map((message) => (
                <div key={message.id}>
                  <div
                    className={cn(
                      'flex gap-2 mb-2',
                      message.type === 'user' && 'flex-row-reverse'
                    )}
                  >
                    {message.type === 'agent' && (
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=Support" />
                        <AvatarFallback>SA</AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={cn(
                        'max-w-xs px-4 py-2 rounded-lg text-sm leading-relaxed',
                        message.type === 'user'
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-gray-100 text-gray-900 rounded-bl-none'
                      )}
                    >
                      {message.content}
                    </div>
                  </div>

                  {/* Sources */}
                  {message.sources && message.sources.length > 0 && (
                    <div className="ml-10 mt-2 space-y-2">
                      {message.sources.map((source, idx) => (
                        <a
                          key={idx}
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-2 bg-blue-50 border border-blue-200 rounded text-xs hover:bg-blue-100 transition-colors"
                        >
                          <div className="flex items-start gap-2">
                            <LinkIcon className="h-3 w-3 text-blue-600 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="font-semibold text-blue-900">{source.title}</p>
                              <p className="text-blue-700 line-clamp-2">{source.snippet}</p>
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Feedback Buttons */}
                  {message.type === 'agent' && message.id !== messages[0].id && (
                    <div className="ml-10 mt-2 flex gap-2">
                      <button
                        onClick={() => setFeedback({ ...feedback, [message.id]: 'up' })}
                        className={cn(
                          'p-1 rounded hover:bg-gray-200 transition-colors',
                          feedback[message.id] === 'up'
                            ? 'bg-gray-200 text-green-600'
                            : 'text-gray-500'
                        )}
                        title="Helpful"
                      >
                        <ThumbsUp className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setFeedback({ ...feedback, [message.id]: 'down' })}
                        className={cn(
                          'p-1 rounded hover:bg-gray-200 transition-colors',
                          feedback[message.id] === 'down'
                            ? 'bg-gray-200 text-red-600'
                            : 'text-gray-500'
                        )}
                        title="Not helpful"
                      >
                        <ThumbsDown className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {/* Suggestions */}
                  {message.suggestions && message.suggestions.length > 0 && (
                    <div className="mt-3 ml-10 space-y-2">
                      <p className="text-xs text-gray-500 font-medium">Suggested topics:</p>
                      {message.suggestions.map((suggestion, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleQuickReply(suggestion)}
                          className="block w-full text-left px-3 py-2 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 rounded border border-blue-200 transition-colors"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-gray-400 mt-1 ml-10">
                    {message.timestamp.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              ))}

              {isLoading && (
                <div className="flex gap-2">
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=Support" />
                    <AvatarFallback>SA</AvatarFallback>
                  </Avatar>
                  <div className="bg-gray-100 px-4 py-2 rounded-lg rounded-bl-none">
                    <div className="flex gap-1">
                      <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce"></span>
                      <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce delay-100"></span>
                      <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce delay-200"></span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Quick Replies */}
          {messages.length === 1 && !isLoading && (
            <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
              <p className="text-xs text-gray-600 font-medium mb-2">Quick replies:</p>
              <div className="space-y-2">
                {quickReplies.map((reply, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      handleQuickReply(reply)
                      setInputValue(reply)
                      setTimeout(() => handleSendMessage(), 0)
                    }}
                    className="block w-full text-left px-3 py-2 text-sm bg-white hover:bg-blue-50 text-gray-700 rounded border border-gray-200 hover:border-blue-300 transition-colors text-xs"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="border-t border-gray-200 p-3 bg-white space-y-2">
            <div className="flex gap-2">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSendMessage()
                  }
                }}
                placeholder="Type your message..."
                className="resize-none min-h-10 max-h-20 text-sm"
                disabled={isLoading}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isLoading}
                size="sm"
                className="self-end"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>

            {inputValue.length > 120 && (
              <p className="text-xs text-amber-600 text-right">
                {inputValue.length} characters
              </p>
            )}

            <div className="flex gap-2">
              <Button
                onClick={() => setShowHistory(true)}
                variant="ghost"
                size="sm"
                className="text-xs"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                History
              </Button>
              <Button
                onClick={handleNewConversation}
                variant="ghost"
                size="sm"
                className="text-xs"
              >
                <Plus className="h-4 w-4 mr-1" />
                New
              </Button>
              <Button
                onClick={handleClearChat}
                variant="ghost"
                size="sm"
                className="text-xs"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Clear
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Conversation History Panel */}
      {showHistory && isWidgetOpen && (
        <div className="fixed bottom-6 right-6 translate-x-[-408px] w-80 h-[600px] bg-white rounded-lg shadow-2xl flex flex-col z-50 border border-gray-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-700 to-slate-800 text-white p-4 flex items-center justify-between">
            <h3 className="font-semibold">Conversation History</h3>
            <button
              onClick={() => setShowHistory(false)}
              className="p-1 hover:bg-slate-600 rounded transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Search */}
          <div className="p-3 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 text-sm"
              />
            </div>
          </div>

          {/* Conversations List */}
          <ScrollArea className="flex-1">
            {filteredConversations.length === 0 ? (
              <div className="p-4 text-center">
                <p className="text-sm text-gray-500">No conversations yet</p>
              </div>
            ) : (
              <div className="space-y-2 p-3">
                {filteredConversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => handleLoadConversation(conv)}
                    className={cn(
                      'w-full text-left p-3 rounded border transition-colors',
                      conv.id === currentConversation?.id
                        ? 'bg-blue-50 border-blue-300'
                        : 'bg-white border-gray-200 hover:bg-gray-50'
                    )}
                  >
                    <p className="font-medium text-sm line-clamp-1">
                      {conv.messages[1]?.content || 'Conversation'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {conv.lastMessageAt.toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
