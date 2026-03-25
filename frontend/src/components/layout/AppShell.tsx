import { ReactNode } from "react";
import Topbar from "./Topbar";
import Sidebar from "./Sidebar";
import LoadingBar from "../common/LoadingBar";

type Props = { children: ReactNode };

export default function AppShell({ children }: Props) {
  return (
    <div className="app-grid">
      <LoadingBar />
      <Topbar />
      <Sidebar />
      <main className="content">{children}</main>
    </div>
  );
}
