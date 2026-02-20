import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { LayoutWrapper } from '@/components/LayoutWrapper'

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
})

export const metadata: Metadata = {
    title: 'FNP-Intel | Monitor Legislativo',
    description: 'Plataforma de Inteligência Legislativa — Frente Nacional de Prefeitos',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="pt-BR" className="dark">
            <body className={`${inter.variable} ${inter.className}`}>
                <LayoutWrapper>{children}</LayoutWrapper>
            </body>
        </html>
    )
}
