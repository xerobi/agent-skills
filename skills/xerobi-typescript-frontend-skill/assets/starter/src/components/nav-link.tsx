import { Link } from '@tanstack/react-router'
import type { ComponentProps } from 'react'

/**
 * Xerobi navigation passes `href`; TanStack's Link builds its own from `to` and ignores it.
 * This maps one to the other, so menu items point where they say.
 */
export function NavLink({ href = '', ...props }: ComponentProps<'a'>) {
  if (/^[a-z]+:/i.test(href)) return <a href={href} {...props} />
  return <Link to={href as '/'} {...props} />
}
