import React, { useState, useEffect, useCallback } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatusBadge from '../components/common/StatusBadge';
import GlucoseChart from '../components/charts/GlucoseChart';
import reportService from '../services/reportService';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  DocumentArrowDownIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  BeakerIcon,
} from '@heroicons/react/24/outline';

type ReportType = 'weekly' | 'monthly' | 'custom';

const Reports: React.FC = () => {
  const [reportType, setReportType] = useState<ReportType>('weekly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const generateReport = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { type: reportType };
      if (reportType === 'custom') {
        if (!startDate || !endDate) { toast.error('Select start and end dates'); setLoading(false); return; }
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const res = await reportService.generateReport(params);
      if (res.success) setReportData(res.data);
    } catch {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  }, [reportType, startDate, endDate]);

  useEffect(() => { generateReport(); }, []);  // load weekly on mount

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const doc = new jsPDF();

      doc.setFontSize(20);
      doc.text('Diabetes Management Report', 20, 20);
      doc.setFontSize(12);
      doc.text(`Type: ${reportType} · Generated: ${format(new Date(), 'MMM d, yyyy HH:mm')}`, 20, 30);

      let y = 50;
      if (reportData?.glucoseStats) {
        doc.setFontSize(14);
        doc.text('Glucose Summary', 20, y);
        y += 8;
        doc.setFontSize(11);
        doc.text(`Average: ${Math.round(reportData.glucoseStats.avgGlucose)} mg/dL`, 20, y); y += 6;
        doc.text(`Min: ${Math.round(reportData.glucoseStats.minGlucose)} mg/dL`, 20, y); y += 6;
        doc.text(`Max: ${Math.round(reportData.glucoseStats.maxGlucose)} mg/dL`, 20, y); y += 6;
        doc.text(`Total readings: ${reportData.glucoseStats.totalReadings}`, 20, y); y += 15;
      }

      if (reportData?.medicationAdherence) {
        doc.setFontSize(14);
        doc.text('Medication Adherence', 20, y); y += 8;
        doc.setFontSize(11);
        reportData.medicationAdherence.forEach((med: any) => {
          doc.text(`${med.medicationName}: ${Math.round(med.adherenceRate)}%`, 20, y); y += 6;
        });
      }

      doc.save(`diabetes-report-${reportType}-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
      toast.success('Report exported as PDF');
    } catch {
      toast.error('Failed to export PDF');
    } finally {
      setExporting(false);
    }
  };

  const glucoseChartData = reportData?.glucoseTrend?.map((d: any) => ({
    date: d.date,
    avgGlucose: Math.round(d.avgGlucose),
    minGlucose: Math.round(d.minGlucose),
    maxGlucose: Math.round(d.maxGlucose),
  })) || [];

  return (
    <Layout pageTitle="Reports">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Comprehensive health insights</p>
        </div>
        <Button
          leftIcon={<DocumentArrowDownIcon className="w-4 h-4" />}
          variant="secondary"
          isLoading={exporting}
          onClick={handleExportPDF}
          disabled={!reportData}
        >
          Export PDF
        </Button>
      </div>

      {/* Report Type Selector */}
      <Card className="mb-6" padding="md">
        <div className="flex flex-wrap gap-2 mb-4">
          {(['weekly', 'monthly', 'custom'] as ReportType[]).map((t) => (
            <button
              key={t}
              onClick={() => setReportType(t)}
              className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-colors ${
                reportType === t
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {reportType === 'custom' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4">
            <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            <div className="flex items-end">
              <Button onClick={generateReport} isLoading={loading} fullWidth>Generate</Button>
            </div>
          </div>
        )}

        {reportType !== 'custom' && (
          <Button size="sm" onClick={generateReport} isLoading={loading}>
            Refresh Report
          </Button>
        )}
      </Card>

      {loading ? (
        <LoadingSpinner text="Generating report..." />
      ) : !reportData ? null : (
        <>
          {/* Period info */}
          {reportData.period && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Period: {format(new Date(reportData.period.start), 'MMM d')} – {format(new Date(reportData.period.end), 'MMM d, yyyy')}
            </p>
          )}

          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {reportData.glucoseStats && (
              <>
                <Card padding="sm" className="text-center">
                  <p className="text-xs text-gray-500">Avg Glucose</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{Math.round(reportData.glucoseStats.avgGlucose)}</p>
                  <p className="text-xs text-gray-400">mg/dL</p>
                </Card>
                <Card padding="sm" className="text-center">
                  <p className="text-xs text-gray-500">Readings</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{reportData.glucoseStats.totalReadings}</p>
                </Card>
              </>
            )}
            {reportData.mealStats && (
              <Card padding="sm" className="text-center">
                <p className="text-xs text-gray-500">Total Meals</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{reportData.mealStats.totalMeals}</p>
              </Card>
            )}
            {reportData.activityStats && (
              <Card padding="sm" className="text-center">
                <p className="text-xs text-gray-500">Activity (min)</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{Math.round(reportData.activityStats.totalDuration || 0)}</p>
              </Card>
            )}
          </div>

          {/* Glucose Trend Chart */}
          {glucoseChartData.length > 0 && (
            <Card className="mb-6" padding="md">
              <div className="flex items-center gap-2 mb-4">
                <BeakerIcon className="w-5 h-5 text-primary-600" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Glucose Trend</h3>
              </div>
              <GlucoseChart data={glucoseChartData} />
            </Card>
          )}

          {/* Status Distribution */}
          {reportData.glucoseStatusDistribution?.length > 0 && (
            <Card className="mb-6" padding="md">
              <div className="flex items-center gap-2 mb-4">
                <ChartBarIcon className="w-5 h-5 text-primary-600" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Glucose Status Distribution</h3>
              </div>
              <div className="space-y-3">
                {reportData.glucoseStatusDistribution.map((s: any) => {
                  const total = reportData.glucoseStatusDistribution.reduce((acc: number, d: any) => acc + d.count, 0);
                  const pct = total ? Math.round((s.count / total) * 100) : 0;
                  return (
                    <div key={s._id} className="flex items-center gap-4">
                      <div className="w-32"><StatusBadge status={s._id} /></div>
                      <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-2.5">
                        <div
                          className={`h-2.5 rounded-full ${
                            s._id === 'normal' ? 'bg-emerald-500' :
                            s._id === 'high' ? 'bg-orange-500' :
                            s._id === 'very_high' ? 'bg-red-600' :
                            s._id === 'low' ? 'bg-yellow-500' : 'bg-red-700'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400 w-12 text-right">
                        {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Medication Adherence */}
          {reportData.medicationAdherence?.length > 0 && (
            <Card padding="md">
              <div className="flex items-center gap-2 mb-4">
                <ClipboardDocumentListIcon className="w-5 h-5 text-primary-600" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Medication Adherence</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-700">
                      <th className="text-left py-2 font-semibold text-gray-500 dark:text-gray-400">Medication</th>
                      <th className="text-center py-2 font-semibold text-gray-500 dark:text-gray-400">Taken</th>
                      <th className="text-center py-2 font-semibold text-gray-500 dark:text-gray-400">Missed</th>
                      <th className="text-center py-2 font-semibold text-gray-500 dark:text-gray-400">Adherence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                    {reportData.medicationAdherence.map((med: any) => {
                      const rate = Math.round(med.adherenceRate);
                      return (
                        <tr key={med._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                          <td className="py-3 text-gray-800 dark:text-gray-200 font-medium">{med.medicationName}</td>
                          <td className="py-3 text-center text-emerald-600 font-medium">{med.takenCount}</td>
                          <td className="py-3 text-center text-red-500 font-medium">{med.missedCount}</td>
                          <td className="py-3 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              rate >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' :
                              rate >= 50 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300' :
                              'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                            }`}>
                              {rate}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </Layout>
  );
};

export default Reports;
