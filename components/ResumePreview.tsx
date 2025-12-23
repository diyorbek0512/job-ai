import React, { useRef, useState } from 'react';
import { ResumeData, ResumeDesignConfig } from '../types';
import { Printer, FileText, Image as ImageIcon, ZoomIn, ZoomOut, Mail, Phone, MapPin, Globe } from 'lucide-react';

interface ResumePreviewProps {
  data: ResumeData;
  design: ResumeDesignConfig;
}

declare global {
  interface Window {
    html2canvas: any;
  }
  interface Navigator {
    msSaveOrOpenBlob?: (blob: any, defaultName?: string) => boolean;
  }
}

const ResumePreview: React.FC<ResumePreviewProps> = ({ data, design }) => {
  const resumeRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.8);

  const handlePrint = () => {
    window.print();
  };

  const handleExportDoc = () => {
    const preHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Resume</title></head><body>`;
    const postHtml = "</body></html>";
    const html = preHtml + (resumeRef.current?.innerHTML || "") + postHtml;

    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword'
    });

    const url = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(html);
    const downloadLink = document.createElement("a");
    document.body.appendChild(downloadLink);
    
    if (navigator.msSaveOrOpenBlob) {
      navigator.msSaveOrOpenBlob(blob, 'resume.doc');
    } else {
      downloadLink.href = url;
      downloadLink.download = 'resume.doc';
      downloadLink.click();
    }
    document.body.removeChild(downloadLink);
  };

  const handleExportPng = () => {
    if (window.html2canvas && resumeRef.current) {
      // Temporarily reset transform for clean capture
      const originalTransform = resumeRef.current.parentElement?.style.transform;
      if (resumeRef.current.parentElement) {
        resumeRef.current.parentElement.style.transform = 'none';
      }
      
      window.html2canvas(resumeRef.current, { scale: 2, useCORS: true }).then((canvas: HTMLCanvasElement) => {
        // Restore transform
        if (resumeRef.current?.parentElement && originalTransform) {
          resumeRef.current.parentElement.style.transform = originalTransform;
        }
        
        const link = document.createElement('a');
        link.download = 'resume.png';
        link.href = canvas.toDataURL();
        link.click();
      });
    } else {
      alert("Image export library loading... please try again in a moment.");
    }
  };

  // Helper styles based on config
  const fontFamily = design.font === 'SERIF' ? 'font-serif' : 'font-sans';
  const baseFontSize = design.fontSize === 'SMALL' ? 'text-sm' : design.fontSize === 'MEDIUM' ? 'text-base' : 'text-lg';
  const smallTextSize = design.fontSize === 'SMALL' ? 'text-xs' : design.fontSize === 'MEDIUM' ? 'text-sm' : 'text-base';
  
  // --- ATS Layout ---
  const ATSLayout = () => (
    <div className={`bg-white text-black p-10 min-h-[1123px] w-[794px] mx-auto leading-relaxed ${fontFamily}`}>
      {/* Header */}
      <div className="border-b-2 border-black pb-4 mb-6 text-center">
        <h1 className="text-3xl font-bold uppercase tracking-wider mb-2">{data.personalInfo.fullName}</h1>
        <p className="font-medium text-gray-800 mb-2">{data.personalInfo.role}</p>
        <div className={`flex justify-center flex-wrap gap-3 ${smallTextSize} text-gray-700`}>
          <span>{data.personalInfo.email}</span>
          <span className="text-gray-400">•</span>
          <span>{data.personalInfo.phone}</span>
          <span className="text-gray-400">•</span>
          <span>{data.personalInfo.location}</span>
          {data.personalInfo.linkedin && (
             <>
             <span className="text-gray-400">•</span>
             <span>{data.personalInfo.linkedin.replace(/^https?:\/\//, '')}</span>
             </>
          )}
          {data.personalInfo.portfolio && (
             <>
             <span className="text-gray-400">•</span>
             <span>{data.personalInfo.portfolio.replace(/^https?:\/\//, '')}</span>
             </>
          )}
        </div>
      </div>

      {/* Summary */}
      {data.personalInfo.summary && (
        <div className="mb-6">
          <h2 className="text-sm font-bold uppercase tracking-widest border-b border-gray-300 mb-3 pb-1">Professional Summary</h2>
          <p className={`${baseFontSize} text-gray-900`}>{data.personalInfo.summary}</p>
        </div>
      )}

      {/* Skills */}
      {data.skills.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-bold uppercase tracking-widest border-b border-gray-300 mb-3 pb-1">Technical Skills</h2>
          <p className={`${baseFontSize} text-gray-900`}>{data.skills.join(', ')}</p>
        </div>
      )}

      {/* Experience */}
      {data.experience.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-bold uppercase tracking-widest border-b border-gray-300 mb-3 pb-1">Professional Experience</h2>
          {data.experience.map((exp) => (
            <div key={exp.id} className="mb-4">
              <div className="flex justify-between items-baseline mb-1">
                <h3 className="font-bold text-lg">{exp.role}</h3>
                <span className={`${smallTextSize} font-medium`}>{exp.duration}</span>
              </div>
              <div className={`${baseFontSize} italic text-gray-800 mb-2`}>{exp.company}</div>
              <p className={`${baseFontSize} whitespace-pre-line text-gray-800`}>{exp.details}</p>
            </div>
          ))}
        </div>
      )}

      {/* Education */}
      {data.education.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-bold uppercase tracking-widest border-b border-gray-300 mb-3 pb-1">Education</h2>
          {data.education.map((edu) => (
            <div key={edu.id} className="mb-2">
              <div className="flex justify-between items-baseline">
                <div className="font-bold">{edu.school}</div>
                <div className={smallTextSize}>{edu.year}</div>
              </div>
              <div className={baseFontSize}>{edu.degree}</div>
              {edu.description && <div className={`${smallTextSize} text-gray-600 mt-1`}>{edu.description}</div>}
            </div>
          ))}
        </div>
      )}

      {/* Projects */}
      {data.projects.length > 0 && (
         <div className="mb-6">
           <h2 className="text-sm font-bold uppercase tracking-widest border-b border-gray-300 mb-3 pb-1">Projects</h2>
           {data.projects.map((proj) => (
             <div key={proj.id} className="mb-3">
               <div className="font-bold">{proj.name}</div>
               <p className={baseFontSize}>{proj.description}</p>
               {proj.link && <a href={proj.link} className={`${smallTextSize} text-blue-900 underline`}>{proj.link}</a>}
             </div>
           ))}
         </div>
      )}
    </div>
  );

  // --- Visual Layout ---
  const VisualLayout = () => (
    <div className={`bg-white text-slate-800 min-h-[1123px] w-[794px] mx-auto flex font-sans shadow-lg`}>
      {/* Sidebar */}
      <div 
        className="w-[30%] text-white p-6 flex flex-col gap-8"
        style={{ backgroundColor: '#1e293b' }} // Dark Slate Sidebar default
      >
        <div className="text-center">
           <div 
             className="w-24 h-24 rounded-full mx-auto flex items-center justify-center text-3xl font-bold mb-4 text-white shadow-lg"
             style={{ backgroundColor: design.accentColor }}
           >
            {data.personalInfo.fullName.charAt(0)}
           </div>
           <h3 className="text-sm font-medium opacity-80 uppercase tracking-widest">Contact</h3>
        </div>

        <div className={`space-y-4 ${smallTextSize} text-slate-300`}>
          <div className="break-words flex items-start gap-3">
            <Mail size={16} className="mt-0.5 shrink-0 opacity-70" />
            <div>
              {data.personalInfo.email}
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone size={16} className="mt-0.5 shrink-0 opacity-70" />
            <div>
              {data.personalInfo.phone}
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin size={16} className="mt-0.5 shrink-0 opacity-70" />
            <div>
              {data.personalInfo.location}
            </div>
          </div>
          {data.personalInfo.portfolio && (
             <div className="break-words flex items-start gap-3">
               <Globe size={16} className="mt-0.5 shrink-0 opacity-70" />
               <div>
                 {data.personalInfo.portfolio.replace(/^https?:\/\//, '')}
               </div>
             </div>
          )}
        </div>

        <div>
           <h3 className="text-sm font-bold uppercase tracking-widest mb-4 border-b border-slate-700 pb-2">Skills</h3>
           <div className="flex flex-wrap gap-2">
             {data.skills.map((skill, i) => (
               <span key={i} className="bg-slate-700/50 text-xs px-2 py-1 rounded border border-slate-700">{skill.trim()}</span>
             ))}
           </div>
        </div>

        <div>
           <h3 className="text-sm font-bold uppercase tracking-widest mb-4 border-b border-slate-700 pb-2">Education</h3>
           {data.education.map((edu) => (
             <div key={edu.id} className="mb-4">
               <div className={`font-bold text-white ${smallTextSize}`}>{edu.degree}</div>
               <div className="text-slate-400 text-xs">{edu.school}</div>
               <div className="text-xs text-slate-500 mt-1">{edu.year}</div>
             </div>
           ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="w-[70%] p-8">
         <div className="mb-10">
            <h1 
              className="text-4xl font-bold leading-tight mb-2"
              style={{ color: '#0f172a' }}
            >
              {data.personalInfo.fullName}
            </h1>
            <p 
              className="text-xl font-medium mb-6"
              style={{ color: design.accentColor }}
            >
              {data.personalInfo.role}
            </p>
            <p className={`${baseFontSize} text-slate-600 leading-relaxed`}>
              {data.personalInfo.summary}
            </p>
         </div>

         <div className="mb-8">
            <h3 
              className="text-lg font-bold uppercase tracking-widest border-b-2 mb-6 pb-2 inline-block"
              style={{ borderColor: design.accentColor, color: '#0f172a' }}
            >
              Experience
            </h3>
            {data.experience.map((exp) => (
              <div key={exp.id} className="mb-8 relative pl-6 border-l-2 border-slate-100">
                <div 
                  className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full"
                  style={{ backgroundColor: design.accentColor }}
                ></div>
                <div className="flex justify-between items-baseline mb-1">
                  <h4 className="font-bold text-lg text-slate-800">{exp.role}</h4>
                  <span className={`text-xs font-bold px-2 py-1 rounded bg-slate-100 text-slate-600`}>{exp.duration}</span>
                </div>
                <div className="text-sm font-semibold text-slate-500 mb-3">{exp.company}</div>
                <p className={`${baseFontSize} text-slate-600 whitespace-pre-line leading-relaxed`}>{exp.details}</p>
              </div>
            ))}
         </div>

         {data.projects.length > 0 && (
           <div className="mb-8">
              <h3 
                className="text-lg font-bold uppercase tracking-widest border-b-2 mb-6 pb-2 inline-block"
                style={{ borderColor: design.accentColor, color: '#0f172a' }}
              >
                Projects
              </h3>
              <div className="grid grid-cols-1 gap-4">
                {data.projects.map((proj) => (
                  <div key={proj.id} className="bg-slate-50 p-4 rounded-lg border border-slate-100 hover:border-slate-200 transition-colors">
                    <h4 className="font-bold text-slate-800">{proj.name}</h4>
                    <p className={`${smallTextSize} text-slate-600 mt-1`}>{proj.description}</p>
                  </div>
                ))}
              </div>
           </div>
         )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col items-center h-full">
       {/* Toolbar */}
       <div className="w-full max-w-[800px] mb-6 flex justify-between items-center bg-slate-900/80 backdrop-blur border border-slate-800 p-2 rounded-xl sticky top-2 z-50 shadow-2xl no-print">
         <div className="flex items-center gap-2 pl-2">
            <button 
              onClick={() => setZoom(prev => Math.max(0.4, prev - 0.1))}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              title="Zoom Out"
            >
              <ZoomOut size={18} />
            </button>
            <span className="text-xs font-medium text-slate-400 min-w-[3rem] text-center">{Math.round(zoom * 100)}%</span>
            <button 
              onClick={() => setZoom(prev => Math.min(1.5, prev + 0.1))}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              title="Zoom In"
            >
              <ZoomIn size={18} />
            </button>
         </div>
         <div className="flex gap-2">
           <button onClick={handlePrint} className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition-colors">
             <Printer size={14} /> PDF
           </button>
           <button onClick={handleExportPng} className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors border border-slate-700">
             <ImageIcon size={14} /> PNG
           </button>
           <button onClick={handleExportDoc} className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors border border-slate-700">
             <FileText size={14} /> DOC
           </button>
         </div>
       </div>

       {/* Render Area - Simulating a scrollable viewport for the paper */}
       <div className="flex-1 w-full overflow-auto bg-slate-950/50 rounded-xl p-8 resume-print-container relative">
         <div 
            className="mx-auto w-fit origin-top transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
         >
           <div id="resume-content" ref={resumeRef} className="resume-paper bg-white">
             {design.template === 'ATS' ? <ATSLayout /> : <VisualLayout />}
           </div>
         </div>
       </div>
    </div>
  );
};

export default ResumePreview;