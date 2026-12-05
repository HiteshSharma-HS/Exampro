import Hero from '../components/landing/Hero';
import { Stats, Features, HowItWorks, UpcomingExams } from '../components/landing/Sections';
import { DashboardPreview, Testimonials, FAQ } from '../components/landing/Extras';

export default function Landing() {
  return (<><Hero /><Stats /><Features /><HowItWorks /><DashboardPreview /><UpcomingExams /><Testimonials /><FAQ /></>);
}
