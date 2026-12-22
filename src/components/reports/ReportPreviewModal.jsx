import React from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog } from 'hds-react'
import ReportTable from './ReportTable'

function ReportPreviewModal({
  open,
  handleClose,
  report,
  headers,
  handleSubmit,
  noData,
  isReportLoading,
  blockColumn,
  cancelReportLoading
}) {
  const { t } = useTranslation()

  if (!open) return null

  const renderReportContent = () => {
    if (!report || report.length === 0) {
      return null
    }

    return report.map(current => {
      return (
        <div key={current.date} className="report-date">
          {`${blockColumn || ''} ${current.date }`}
          {current.rows && (
            <ReportTable columns={headers.slice(1, headers.length)} data={current.rows} />
          )}
        </div>
      )
    })
  }

  return (
    <Dialog
      id="report-preview-modal"
      aria-labelledby="report-preview-modal-title"
      aria-describedby="report-preview-modal-content"
      className="preview-modal"
      isOpen
      close={handleClose}
      closeButtonLabelText={t('common.close')}
      scrollable
    >
      <Dialog.Header
        id="report-preview-modal-title"
        title={t('reports.presentation-report.title')}
      />
      <Dialog.ActionButtons className="preview-modal__actions">
        <Button
          variant="secondary"
          isLoading={isReportLoading}
          loadingText={t('reports.create-report')}
          type="button"
          onClick={handleSubmit}
        >
          {t('reports.create-report')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={cancelReportLoading}
          loadingText={t('reports.cancel-report')}
          disabled={!isReportLoading}
        >
          {t('reports.cancel-report')}
        </Button>
      </Dialog.ActionButtons>
      <Dialog.Content id="report-preview-modal-content">
        <div className="preview-modal__content">
          {!noData && <div>{t('reports.presentation-report.infoText')}</div>}
          {!noData && renderReportContent()}
          {noData && (
            <div className="empty-report">
              {t('reports.presentation-report.empty-report')}
            </div>
          )}
        </div>
      </Dialog.Content>
    </Dialog>
  )
}

export default ReportPreviewModal
