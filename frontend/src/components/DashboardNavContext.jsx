'use client'

import { createContext, useContext } from 'react'

export const DashboardNavContext = createContext({
  activePath: '/dashboard',
  navigateTab: () => {},
})

export function useDashboardNav() {
  return useContext(DashboardNavContext)
}
