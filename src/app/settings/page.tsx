import { ThemeButton } from '@/components/shell';
export default function Settings() {
  return <main id="main" className="page-width settings"><h1>Settings</h1><div className="settings-row"><div><h2>Appearance</h2><p>Switch between light and dark themes.</p></div><ThemeButton /></div></main>;
}
