import { createContext, useContext } from 'react'

export const LessonContext = createContext<{ moduleId: string }>({ moduleId: 'unknown' })
export const useLesson = () => useContext(LessonContext)
