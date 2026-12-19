import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata={title:"WishTree — One tree, a world of wishes",description:"Hang your Christmas wish on our community tree and share your own festive card.",icons:{icon:"/favicon.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
