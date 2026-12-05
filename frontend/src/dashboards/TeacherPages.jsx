import { Link } from 'react-router-dom';
import { FileText, Users, CheckCircle2, Target, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useFetch from '../hooks/useFetch';
import { get } from '../services/api';
import { DataState, PageHeader, StatCard } from '../components/ui';
import { ChartCard, Bars, Donut } from '../components/charts';

export function TeacherDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => get('/teacher/stats'), []);
  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle="How your exams are performing" action={<Link to="/teacher/exams" className="btn-primary"><Plus className="h-4 w-4" />Create or manage exams</Link>} />
      <DataState loading={loading} error={error} onRetry={reload}>
        {data && (<>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={FileText} label="Exams created" value={data.totalExams} hint={`${data.publishedExams} published`} tone="blue" />
            <StatCard icon={Users} label="Enrolled students" value={data.enrolledStudents} hint="Students who started an exam" tone="violet" />
            <StatCard icon={CheckCircle2} label="Completed examinations" value={data.completedExams} tone="emerald" />
            <StatCard icon={Target} label="Average student score" value={`${data.averageScore}%`} hint={`${data.submissions} submissions`} tone="amber" />
          </div>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <ChartCard title="Average score by exam (%)" empty={!data.perExam.length}><Bars data={data.perExam} x="name" keys={[{ key: 'average', name: 'Average %' }]} colors={['#8b5cf6']} /></ChartCard>
            <ChartCard title="Score distribution" subtitle="Submissions by score range (%)" empty={!data.submissions}><Bars data={data.distribution} x="range" keys={[{ key: 'count', name: 'Students' }]} /></ChartCard>
            <ChartCard title="Pass / fail" empty={!data.submissions}><Donut data={[{ name: 'Passed', value: data.passed }, { name: 'Failed', value: data.failed }]} /></ChartCard>
          </div>
        </>)}
      </DataState>
    </>
  );
}
