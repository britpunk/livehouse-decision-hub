import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import type { AppDataset } from '../types';
import { Modal } from './ui';

interface DataSyncModalProps {
  open: boolean;
  onClose: () => void;
  dataset: AppDataset;
  onImportDataset: (next: AppDataset) => void;
  onResetLocal: () => void;
}

export function DataSyncModal({
  open,
  onClose,
  dataset,
  onImportDataset,
  onResetLocal,
}: DataSyncModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleExportFull = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `livehouse-decision-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ type: 'ok', text: '已导出完整 JSON 数据快照（含你当前的盲测更新与新艺人队列）。' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppDataset;
      if (!parsed || !Array.isArray(parsed.artists) || !parsed.summary) {
        throw new Error('JSON 缺少必要的 artists 或 summary 字段');
      }
      onImportDataset(parsed);
      setStatusMsg({
        type: 'ok',
        text: `成功导入 ${parsed.artists.length} 位艺人、${parsed.predictions?.length ?? 0} 条盲测记录与 ${parsed.requests?.length ?? 0} 条评估队列！`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'JSON 解析失败',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        setStatusMsg(null);
        onClose();
      }}
      title="数据同步 · JSON 导入与导出"
      subtitle={`当前加载：${dataset.artists.length} 位艺人 · ${dataset.predictions.length} 条盲测 · ${dataset.requests.length} 条评估队列（快照日期：${dataset.summary.latestDataDate}）`}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4 text-xs">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-slate-600 leading-relaxed">
          本应用为纯前端独立版本，无需飞书账号。你在「开票前盲测下注」与「添加新艺人队列」中所作的新增或复盘更新会自动保存在本机浏览器中；如需与同事同步或更新全量模型数据，可使用下方的导出/导入功能。
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExportFull}
            className="flex flex-col items-start gap-1.5 rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 text-left hover:bg-blue-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 font-semibold text-blue-800">
              <Download className="h-4 w-4" />
              导出完整 JSON 快照
            </div>
            <span className="text-[11px] text-blue-700/80">
              包含 594 位艺人及当前本机所有新增/复盘修改
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex flex-col items-start gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-left hover:bg-emerald-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
              <Upload className="h-4 w-4" />
              导入新版 JSON 数据
            </div>
            <span className="text-[11px] text-emerald-700/80">
              即时在当前页面加载更新后的艺人库或盲测账本
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {statusMsg && (
          <div
            className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 ${
              statusMsg.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {statusMsg.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              onResetLocal();
              setStatusMsg({ type: 'ok', text: '已重置为初始云端加密快照数据。' });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            清除本地修改并恢复快照
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>
    </Modal>
  );
}
