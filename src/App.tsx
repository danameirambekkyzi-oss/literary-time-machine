import { lazy, Suspense } from 'react';
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import { DEMO } from './lib/api';

const Router = DEMO ? MemoryRouter : BrowserRouter;
import { Layout } from './components/Layout';
import { Loader } from './components/ui';
import { UserProvider } from './store/UserStore';
import Home from './pages/Home';

const Eras = lazy(() => import('./pages/Eras').then((m) => ({ default: m.ErasPage })));
const EraDetail = lazy(() => import('./pages/Eras').then((m) => ({ default: m.EraDetailPage })));
const Heroes = lazy(() => import('./pages/Heroes').then((m) => ({ default: m.HeroesPage })));
const HeroDetail = lazy(() => import('./pages/Heroes').then((m) => ({ default: m.HeroDetailPage })));
const HeroChat = lazy(() => import('./pages/Heroes').then((m) => ({ default: m.HeroChatPage })));
const Writers = lazy(() => import('./pages/Writers').then((m) => ({ default: m.WritersPage })));
const WriterDetail = lazy(() => import('./pages/Writers').then((m) => ({ default: m.WriterDetailPage })));
const Quiz = lazy(() => import('./pages/Quiz'));
const Lab = lazy(() => import('./pages/AiTools').then((m) => ({ default: m.LabPage })));
const Assistant = lazy(() => import('./pages/AiTools').then((m) => ({ default: m.AssistantPage })));
const Translator = lazy(() => import('./pages/AiTools').then((m) => ({ default: m.TranslatorPage })));
const Dictionary = lazy(() => import('./pages/Reference').then((m) => ({ default: m.DictionaryPage })));
const Library = lazy(() => import('./pages/Reference').then((m) => ({ default: m.LibraryPage })));
const WorkDetail = lazy(() => import('./pages/Reference').then((m) => ({ default: m.WorkDetailPage })));
const Calendar = lazy(() => import('./pages/Reference').then((m) => ({ default: m.CalendarPage })));
const Profile = lazy(() => import('./pages/Profile'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <UserProvider>
      <Router>
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="eras" element={<Eras />} />
              <Route path="eras/:id" element={<EraDetail />} />
              <Route path="heroes" element={<Heroes />} />
              <Route path="heroes/:id" element={<HeroDetail />} />
              <Route path="heroes/:id/chat" element={<HeroChat />} />
              <Route path="writers" element={<Writers />} />
              <Route path="writers/:id" element={<WriterDetail />} />
              <Route path="quiz" element={<Quiz />} />
              <Route path="lab" element={<Lab />} />
              <Route path="assistant" element={<Assistant />} />
              <Route path="translator" element={<Translator />} />
              <Route path="dictionary" element={<Dictionary />} />
              <Route path="library" element={<Library />} />
              <Route path="library/:id" element={<WorkDetail />} />
              <Route path="calendar" element={<Calendar />} />
              <Route path="profile" element={<Profile />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </Router>
    </UserProvider>
  );
}
