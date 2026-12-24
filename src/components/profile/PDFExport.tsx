
import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { pdf } from '@react-pdf/renderer';
import { usePDFExport } from '@/hooks/usePDFExport';
import { rowClass } from './SettingsList';
import PDFDocument from './PDFDocument';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const PDFExport = () => {
  const { exportToPDF, isExporting } = usePDFExport();
  const { toast } = useToast();

  const handleExport = async (dateRange: number) => {
    try {
      const data = await exportToPDF(dateRange);
      if (!data) return;

      // Generate PDF
      const pdfDoc = <PDFDocument data={data} dateRange={dateRange} />;
      const pdfBlob = await pdf(pdfDoc).toBlob();

      // Create download link
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      
      const patientName = `${data.profile.first_name || ''} ${data.profile.last_name || ''}`.trim() || 'Patient';
      const currentDate = new Date().toISOString().split('T')[0];
      link.download = `glucose-report-${patientName.replace(/\s+/g, '-')}-${currentDate}.pdf`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Export Successful",
        description: "Your glucose report has been downloaded.",
      });

    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to generate PDF report. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={isExporting}
          className={`${rowClass} hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-60`}
        >
          {isExporting ? 'Making your PDF...' : 'Export PDF report'}
          <Download className="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Report period</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="min-h-11 text-[15px]" onClick={() => handleExport(30)}>
          Last 30 days
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11 text-[15px]" onClick={() => handleExport(90)}>
          Last 3 months
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11 text-[15px]" onClick={() => handleExport(180)}>
          Last 6 months
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11 text-[15px]" onClick={() => handleExport(365)}>
          Last year
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default PDFExport;
