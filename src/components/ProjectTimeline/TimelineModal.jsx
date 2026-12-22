import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Button, Tabs, IconCross } from 'hds-react'
import { isGroupAfterLockedGroup } from '../../utils/timeUtil';
import { EDIT_PROJECT_TIMETABLE_FORM } from '../../constants'
import FormField from '../input/FormField'
import { showField } from '../../utils/projectVisibilityUtils'
import textUtil from '../../utils/textUtil'
import PropTypes from 'prop-types'
import './VisTimeline.scss'
import { getFocusableElements } from '../project/projectModalUtils';

const TimelineModal = ({
  open,
  group,
  content,
  deadlinegroup,
  deadlines,
  onClose,
  visValues,
  deadlineSections,
  formSubmitErrors,
  projectPhaseIndex,
  phaseList,
  archived,
  allowedToEdit,
  disabledDates,
  lomapaivat,
  dateTypes,
  groups,
  items,
  sectionAttributes,
  isAdmin,
  initialTab,
  returnFocusGroupId
}) => {

  const { t } = useTranslation();

  const panelRef = React.useRef(null);
  const onCloseRef = React.useRef(onClose);
  const timelineLockedGroup = useSelector(state => state.project.timelineLockedGroup);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocusedElement = document.activeElement;
    const returnFocusElement = returnFocusGroupId
      ? document.getElementById(`edit-button-${returnFocusGroupId}`)
      : null;

    const focusFrame = window.requestAnimationFrame(() => {
      const firstFocusableElement = getFocusableElements('timeline-edit-side-panel')[0];
      (firstFocusableElement || panelRef.current)?.focus();
    });

    const handleKeyDown = (event) => {
      const activeDialog = document.activeElement?.closest?.('dialog[open]');
      if (activeDialog && activeDialog !== panelRef.current) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusableElements = getFocusableElements('timeline-edit-side-panel');
      if (focusableElements.length === 0) {
        event.preventDefault();
        panelRef.current?.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements.at(-1);
      const activeElement = document.activeElement;
      let focusTarget;

      if (!panelRef.current?.contains(activeElement)) {
        focusTarget = firstElement;
      } else if (event.shiftKey && activeElement === firstElement) {
        focusTarget = lastElement;
      } else if (!event.shiftKey && activeElement === lastElement) {
        focusTarget = firstElement;
      }

      if (focusTarget) {
        event.preventDefault();
        focusTarget.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleKeyDown);
      (returnFocusElement || previouslyFocusedElement)?.focus();
    };
  }, [open, returnFocusGroupId]);

  const getFormField = (fieldProps, key, {
    disabled,
    deadlineSection,
    title,
    confirmedValue,
    type,
    tooltip,
    lautakuntaInPast,
    isDeadlineLocked
  }) => {
    if (!showField(fieldProps.field, visValues)) {
      return null
    }
    // Hide ehdotus_nahtaville_aineiston_maaraaika for process sizes L and XL.
    if (fieldProps.field.name.includes("ehdotus_nahtaville_aineiston_maaraaika") && (visValues['kaavaprosessin_kokoluokka'] === 'L' || visValues['kaavaprosessin_kokoluokka'] === 'XL')) {
      return null
    }

    const error = formSubmitErrors?.[fieldProps?.field?.name];
    let className = '';

    if (error === undefined) {
      className = 'modal-field'
    } else {
      className = 'modal-field error-border'
    }
    // Special case since label is used.
    if (fieldProps.field.display === 'checkbox') {
      className = error ? 'error-border' : ''
    }

    let modifiedError = ''
    if (Array.isArray(error)) {
      error.forEach(current => {
        modifiedError = modifiedError + ' ' + current
      })
    } else {
      modifiedError = error
    }

    return (
      <React.Fragment key={key}>
        <FormField
          {...fieldProps}
          formName={EDIT_PROJECT_TIMETABLE_FORM}
          deadlines={deadlines}
          error={modifiedError}
          formValues={visValues}
          className={className}
          isProjectTimetableEdit={true}
          disabled={type === 'date'
            ? (disabled?.disabled || !allowedToEdit)
            : disabled?.disabled}
          lautakuntaInPast={lautakuntaInPast}
          isDeadlineLocked={isDeadlineLocked}
          tooltip={tooltip}
          attributeData={visValues}
          disabledDates={type === 'date' ? disabledDates : undefined}
          lomapaivat={lomapaivat}
          dateTypes={dateTypes}
          deadlineSection={deadlineSection}
          groupName={title}
          visGroups={groups}
          visItems={items}
          deadlineSections={deadlineSections}
          confirmedValue={confirmedValue}
          sectionAttributes={sectionAttributes}
          isAdmin={isAdmin}
          timetable_editable={fieldProps?.field?.timetable_editable}
        />
        {modifiedError && <div className="field-error">{modifiedError}</div>}
      </React.Fragment>
    )
  }

  const getFormFields = (sections, sectionIndex, context) => {
    // Separate the section with the label "Mielipiteet viimeistään"
    const filteredSections = sections.filter(section => section.label !== "Mielipiteet viimeistään");
    const lastSection = sections.find(section => section.label === "Mielipiteet viimeistään");

    // If the section exists, push it to the end of the filteredSections array
    if (lastSection) {
      filteredSections.push(lastSection);
    }

    const formFields = []
    filteredSections.forEach((field, fieldIndex) => {
      formFields.push(getFormField(
        { field },
        `${sectionIndex} - ${fieldIndex}`,
        {
          ...context,
          type: field?.type
        }
      ))
    })
    return formFields
  }

  const isPhaseClosed = (phase) => {
    const idx = phaseList.indexOf(phase);
    return idx > -1 && idx < projectPhaseIndex;
  };

  // Helper to check if lautakunta date is in the past
  const isLautakuntaDateInPast = (group, title, visValues) => {
    // Parse phase and lautakunta index from group/title
    let phaseKey = '';
    let lautakuntaIndex = '';
    if (group === "Ehdotus") {
      phaseKey = 'kaavaehdotus';
    } else if (group === "Tarkistettu ehdotus") {
      phaseKey = 'tarkistettu_ehdotus';
    } else if (group === "Luonnos") {
      phaseKey = 'kaavaluonnos';
    } else {
      // fallback, use group as lowercased and underscored
      phaseKey = group.toLowerCase().replaceAll(/\s+/g, '_');
    }

    // Try to extract index from title, e.g. "Lautakunta-2"
    const LAUTAKUNTA_INDEX_RE = /lautakunta[-\s]*(\d+)/i;
    const safeTitle = typeof title === 'string' ? title.slice(0, 200) : '';
    const match = LAUTAKUNTA_INDEX_RE.exec(safeTitle);
    if (match?.[1]) {
        // omit suffix for "1" to keep existing key logic
        lautakuntaIndex = match[1] === '1' ? '' : `_${match[1]}`;
    }

    // Build the key for visValues
    let dateKey = '';
    if (phaseKey === 'kaavaehdotus') {
      dateKey = `milloin_kaavaehdotus_lautakunnassa${lautakuntaIndex}`;
    } else if (phaseKey === 'tarkistettu_ehdotus') {
      dateKey = `milloin_tarkistettu_ehdotus_lautakunnassa${lautakuntaIndex}`;
    } else if (phaseKey === 'kaavaluonnos') {
      dateKey = `milloin_kaavaluonnos_lautakunnassa${lautakuntaIndex}`;
    } else {
      dateKey = `milloin_${phaseKey}_lautakunnassa${lautakuntaIndex}`;
    }

    const lautakuntaDateStr = visValues[dateKey];
    if (!lautakuntaDateStr) return false;

    const lautakuntaDate = new Date(lautakuntaDateStr);
    const now = new Date();
    return lautakuntaDate < now;
  };

  const _normalize = s =>
    s?.toLowerCase()
      .replaceAll(/[äå]/gi, 'a')
      .replaceAll(/ö/gi, 'o')
      .replaceAll(/\s+/g, '');

  const _lastByPrefixes = (groups, group, prefixes) => {
    const list = groups
      .filter(g => g.nestedInGroup === group && prefixes.some(p => g.content.toLowerCase().startsWith(p)))
      .sort((a, b) => {
        const na = Number.parseInt(a.content.split('-')[1] || '0', 10);
        const nb = Number.parseInt(b.content.split('-')[1] || '0', 10);
        return na - nb;
      });
    return list[list.length - 1]?.content;
  };

  const getConfirmedValue = (group, title) => {
    const splitTitle = title.split('-').map(part => part.toLowerCase());
    splitTitle[1] = splitTitle[1]?.trim() === "1" ? "" : "_" + splitTitle[1]?.trim();

    let confirmedValue;
    if (group === "Ehdotus" && splitTitle[0].trim() === "nähtävilläolo" || group === "Ehdotus" && splitTitle[0].trim() === "nahtavillaolo") {
      confirmedValue = "vahvista_" + group.toLowerCase() + "_esillaolo" + splitTitle[1];
    }
    else if (group === "Tarkistettu ehdotus" && splitTitle[0].trim() === "lautakunta") {
      confirmedValue = "vahvista_" + "tarkistettu_ehdotus_" + "lautakunnassa" + splitTitle[1];
    }
    else if (group !== "Tarkistettu ehdotus" && splitTitle[0].trim() === "lautakunta") {
      if (group === "Luonnos" || group === "Ehdotus") {
        confirmedValue = "vahvista_" + "kaava" + group.toLowerCase() + "_" + splitTitle[0] + splitTitle[1];
      } else {
        confirmedValue = "vahvista_" + group.toLowerCase() + "_" + splitTitle[0] + splitTitle[1];
      }
      // Replace 'lautakunta' with 'lautakunnassa'
      confirmedValue = confirmedValue.replace('lautakunta', 'lautakunnassa');
    }
    else {
      confirmedValue = "vahvista_" + group.toLowerCase() + "_" + splitTitle[0] + "_alkaa" + splitTitle[1];
      confirmedValue = textUtil.replaceScandics(confirmedValue);
    }

    return confirmedValue.replaceAll(/\s+/g, '');
  };

  // build Esilläolo date key
  const getEsillaoloDateKey = (group, index) => {
    const groupKeyMap = {
      'Periaatteet': 'milloin_periaatteet_esillaolo_paattyy',
      'Luonnos': 'milloin_luonnos_esillaolo_paattyy',
      'Ehdotus': 'milloin_ehdotus_esillaolo_paattyy',
      'Tarkistettu ehdotus': 'milloin_tarkistettu_ehdotus_esillaolo_paattyy',
      'OAS': 'milloin_oas_esillaolo_paattyy'
    };
    const base = groupKeyMap[group];
    return base ? `${base}${index}` : null;
  };

  // build Nähtävilläolo date key for Ehdotus
  const getNahtavillaoloDateKey = (group, index, visValues) => {
    if (group !== 'Ehdotus') return null;
    const keyPieni = `milloin_ehdotuksen_nahtavilla_alkaa_pieni${index}`;
    const keyIso = `milloin_ehdotuksen_nahtavilla_alkaa_iso${index}`;
    const keyPlain = `milloin_ehdotuksen_nahtavilla_alkaa${index}`;
    if (visValues[keyPieni]) return keyPieni;
    if (visValues[keyIso]) return keyIso;
    if (visValues[keyPlain]) return keyPlain;
    return null;
  };

  // fallback phase key
  const getPhaseFallbackKey = (group) => {
    const phaseKeyMap = {
      'Ehdotus': 'ehdotus',
      'Tarkistettu ehdotus': 'tarkistettu_ehdotus',
      'Luonnos': 'luonnos',
      'OAS': 'oas',
      'Periaatteet': 'periaatteet'
    };
    const phaseKey = phaseKeyMap[group] || group?.toLowerCase().replace(/\s+/g, '_');
    return `${phaseKey}vaihe_alkaa_pvm`;
  };

  const isEsillaoloOrNahtavillaStartDateInPast = (group, title, visValues) => {
    const lowerTitle = title.toLowerCase();
    let dateKey = null;
    let index = '';

    // Extract index from title, e.g. "Esilläolo - 2"
    const match = lowerTitle.match(/esilläolo\s*-\s*(\d+)/) || lowerTitle.match(/esillaolo\s*-\s*(\d+)/) ||
                  lowerTitle.match(/nähtävilläolo\s*-\s*(\d+)/) || lowerTitle.match(/nahtavillaolo\s*-\s*(\d+)/);
    if (match) {
      index = match[1] === "1" ? '' : `_${match[1]}`;
    }

    if (lowerTitle.includes('esilläolo') || lowerTitle.includes('esillaolo')) {
      dateKey = getEsillaoloDateKey(group, index);
    } else if (lowerTitle.includes('nähtävilläolo') || lowerTitle.includes('nahtavillaolo')) {
      dateKey = getNahtavillaoloDateKey(group, index, visValues);
    }

    if (!dateKey) {
      dateKey = getPhaseFallbackKey(group);
    }

    const dateStr = visValues?.[dateKey];
    if (!dateStr) return false;
    const dt = new Date(dateStr);
    if (Number.isNaN(dt)) return false;
    return dt < new Date();
  };

  const getNextGroupWord = (isLautakunta, isEsillaolo, isNahtavillaolo) => {
    if (isLautakunta) return 'lautakunta';
    if (isEsillaolo) return 'esilläolo';
    if (isNahtavillaolo) return 'nähtävilläolo';
    return 'elementtijoukko';
  };

  const getTooltip = ({ phaseClosed, phaseIsActive, isGroupLocked, confirmed, esillaoloNotConfirmedBeforeLautakunta, esillaoloLockedByLautakunta, anyNahtavillaoloLockedByLautakunta, lautakuntaInPast, anyPast, disableConfirmButton, nextGroupWord }) => {
    if (phaseClosed) return confirmed ? t('deadlines.tooltip.phaseClosedConfirmed') : t('deadlines.tooltip.phaseClosed');
    if (!phaseIsActive) return confirmed ? t('deadlines.tooltip.notActiveConfirmed') : t('deadlines.tooltip.notActive');
    if (isGroupLocked) return confirmed ? t('deadlines.tooltip.groupLockedConfirmed') : t('deadlines.tooltip.groupLocked');
    if (esillaoloNotConfirmedBeforeLautakunta) return t('deadlines.tooltip.lautakuntaNeedsEsillaolo');
    if (esillaoloLockedByLautakunta) return t('deadlines.tooltip.esillaoloLockedByLautakunta');
    if (anyNahtavillaoloLockedByLautakunta) return t('deadlines.tooltip.nahtavillaoloNeedsLautakunta');
    if (lautakuntaInPast) return t('deadlines.tooltip.lautakuntaInPast');
    if (anyPast) return t('deadlines.tooltip.anyPastConfirmed');
    if (disableConfirmButton) return t('deadlines.tooltip.disableConfirmButton', { nextGroupWord });
    return null;
  };

  const getSectionRestrictions = ({
    group,
    title,
    sectionIndex,
    groups,
    visValues,
    archived,
    projectPhaseIndex,
    confirmed
  }) => {
    const nTitle = _normalize(title);

    const isLautakunta = nTitle.includes('lautakunta');
    const isEsillaolo = nTitle.includes('esilläolo') || nTitle.includes('esillaolo');
    const isNahtavillaolo = nTitle.includes('nähtävilläolo') || nTitle.includes('nahtavillaolo');
    const isLXLEhdotus = group === 'Ehdotus' && ["L", "XL"].includes(visValues['kaavaprosessin_kokoluokka']);

    const lastLautakunta = _lastByPrefixes(groups, group, ['lautakunta-']);
    const lastEsillaolo = _lastByPrefixes(groups, group, ['esilläolo-', 'esillaolo-']);
    const lastNahtavillaolo = _lastByPrefixes(groups, group, ['nähtävilläolo-', 'nahtavillaolo-']);

    const isLastLautakunta = isLautakunta && (nTitle === _normalize(lastLautakunta));
    const isLastEsillaolo = isEsillaolo && (nTitle === _normalize(lastEsillaolo));
    const isLastNahtavillaolo = isNahtavillaolo && (nTitle === _normalize(lastNahtavillaolo));

    const lautakuntaInPast = isLautakunta && isLautakuntaDateInPast(group, title, visValues);
    const esillaoloNahtavillaInPast = (isEsillaolo || isNahtavillaolo) && isEsillaoloOrNahtavillaStartDateInPast(group, title, visValues);
    const phaseClosed = isPhaseClosed(group);
    const isGroupLocked = isGroupAfterLockedGroup(timelineLockedGroup, deadlinegroup, deadlineSections);

    const disableConfirmButton =
      phaseClosed ||
      (isLautakunta && !isLastLautakunta) ||
      (isEsillaolo && !isLastEsillaolo) ||
      (isNahtavillaolo && !isLastNahtavillaolo);

    const phaseIndexForGroup = phaseList.findIndex(p => _normalize(p) === _normalize(group));
    const phaseIsActive = phaseIndexForGroup === projectPhaseIndex;
    // New rule: In active phase, Lautakunta cannot be confirmed before Esilläolo is confirmed
    const esillaoloNotConfirmedBeforeLautakunta =
      phaseIsActive && isLautakunta && lastEsillaolo &&
      !visValues[getConfirmedValue(group, lastEsillaolo)];


    // Find all Nahtavillaolo groups in this phase
    const nahtavillaoloGroups = groups
      .filter(g => g.nestedInGroup === group && /nähtävilläolo[-\s]?|nahtavillaolo[-\s]?/i.test(g.content))
      .map(g => g.content);
    // Special rule: Lautakunta confirmation cannot be cancelled while any Nahtavillaolo is confirmed (Ehdotus L/XL)
    const lautakuntaLockedByNahtavillaolo =
      phaseIsActive && isLautakunta && isLXLEhdotus &&
      nahtavillaoloGroups.some(g => visValues[getConfirmedValue(group, g)]) &&
      !!visValues[getConfirmedValue(group, title)];


    // Rule 2: Esilläolo confirmation cannot be cancelled while a Lautakunta is confirmed
    const lautakuntaGroups = groups
      .filter(g => g.nestedInGroup === group && /^lautakunta[-\s]?/i.test(g.content))
      .map(g => g.content);
    
    // Check if ANY Lautakunta in this phase is confirmed (not only the last)
    // Exception: if phase is 'Ehdotus' and project size (kaavaprosessin_kokoluokka) is L or XL, skip locking completely.
    const esillaoloLockedByLautakunta =
      phaseIsActive && isEsillaolo && !isLXLEhdotus &&
      lautakuntaGroups.some(g => visValues[getConfirmedValue(group, g)]) &&
      !!visValues[getConfirmedValue(group, title)];

    const anyNahtavillaoloLockedByLautakunta =
      phaseIsActive && isNahtavillaolo && isLXLEhdotus &&
      lautakuntaGroups.some(g => !visValues[getConfirmedValue(group, g)]);

    const disabled =
      archived ||
      disableConfirmButton ||
      !phaseIsActive ||
      esillaoloNotConfirmedBeforeLautakunta ||
      esillaoloLockedByLautakunta ||
      lautakuntaLockedByNahtavillaolo ||
      anyNahtavillaoloLockedByLautakunta ||
      sectionIndex < projectPhaseIndex;

    const nextGroupWord = getNextGroupWord(isLautakunta, isEsillaolo, isNahtavillaolo);

    // Unify past-date lock for lautakunta and esilläolo/nähtävilläolo; keep prop name for downstream component
    const anyPast = lautakuntaInPast || esillaoloNahtavillaInPast;

    const tooltip = getTooltip({ phaseClosed, phaseIsActive, isGroupLocked, confirmed, esillaoloNotConfirmedBeforeLautakunta, esillaoloLockedByLautakunta, anyNahtavillaoloLockedByLautakunta, lautakuntaInPast, anyPast, disableConfirmButton, nextGroupWord });

    return { lautakuntaInPast: anyPast, tooltip, disabled, isDeadlineLocked: isGroupLocked };
  };


  const normalizeTitle = (group, title) => {
    if (title === undefined && group === "Tarkistettu ehdotus") {
      return "Lautakunta - 1";
    }
    return title;
  };

  const renderSection = (section, sectionIndex, title) => {
    // Normalize title for consistent confirmedValue logic
    const normalizedTitle = normalizeTitle(group, title);

    //grouped_sections specific to timeline with groups and subgroups
    const sections = section?.grouped_sections
    const confirmedValue = getConfirmedValue(group, normalizedTitle);
    const isConfirmed = !!visValues[confirmedValue];

    const renderedSections = []

    const { lautakuntaInPast, tooltip, disabled, isDeadlineLocked } = getSectionRestrictions({
      group,
      title: normalizedTitle,
      sectionIndex,
      groups,
      visValues,
      archived,
      projectPhaseIndex,
      confirmed: isConfirmed
    });

    sections.forEach(subsection => {
      const attr = subsection?.attributes
      if (attr[deadlinegroup]) {
        const clampedInitialTabIndex = Number.isInteger(initialTab) && initialTab >= 0 ? initialTab : 0;
        renderedSections.push(
          <Tabs key={`tab-${sectionIndex}-${normalizedTitle}-${deadlinegroup}-${clampedInitialTabIndex}-${timelineLockedGroup}`} initiallyActiveTab={clampedInitialTabIndex}>
            <Tabs.TabList className='tab-header' style={{ marginBottom: 'var(--spacing-m)' }}>
              {Object.keys(attr[deadlinegroup]).map((key) => {
                let tabContent = key === "default" ? content : key
                if (key === "Esille") tabContent = "Päivämäärät"
                return <Tabs.Tab key={key}>{tabContent}</Tabs.Tab>
              })}
            </Tabs.TabList>
            {Object.entries(attr[deadlinegroup]).map(([key, subsection], index) => {
              // Special case: Tiedottaminen tab unaffected by confirmation
              const confirmationKey = key === "Tiedottaminen" ? null : confirmedValue
              return <Tabs.TabPanel style={{ marginBottom: 'var(--spacing-m)' }} key={`tabPanel-${index}-${subsection}`}>
                {getFormFields(subsection, sectionIndex, {
                  disabled: { disabled },
                  deadlineSection: { deadlineSection: attr[deadlinegroup] },
                  title: normalizedTitle,
                  confirmedValue: confirmationKey,
                  tooltip,
                  lautakuntaInPast,
                  isDeadlineLocked
                })}
              </Tabs.TabPanel>
            })}
          </Tabs>
        )
      }
    })
    return renderedSections
  }

  if (!open) return null;

  return createPortal(
    <dialog
      ref={panelRef}
      className='timeline-edit-right'
      id="timeline-edit-side-panel"
      aria-modal="true"
      aria-label={(group && content) ? `${group} - ${content}` : t('deadlines.edit-deadline-section')}
      tabIndex={-1}
      open
    >
      <div className="timeline-edit-container">
        <div className="timeline-edit-shadow"></div>
        <div className="timeline-edit-content">
          <header className="header">
            <ul className="breadcrumb">
              <li>{group}</li>
              <li>{content}</li>
              <Button
                variant="supplementary"
                onClick={onClose}
                aria-label={t('common.close')}
              >
                <IconCross aria-hidden="true" />
              </Button>
            </ul>
          </header>
          <section className="content">
            <div className='date-content'>
              {deadlineSections.map((section, i) => {
                if (section.title === group) {
                  return <React.Fragment key={section.title}>{renderSection(section, i, content)}</React.Fragment>;
                }
                return null;
              })}
            </div>
          </section>
        </div>
      </div>
    </dialog>,
    document.body
  );
}

TimelineModal.propTypes = {
  open: PropTypes.bool,
  group: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
  content: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
  deadlinegroup: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
  deadlines: PropTypes.array,
  onClose: PropTypes.func,
  visValues: PropTypes.object,
  deadlineSections: PropTypes.array,
  formSubmitErrors: PropTypes.object,
  projectPhaseIndex: PropTypes.number,
  phaseList: PropTypes.array,
  archived: PropTypes.bool,
  allowedToEdit: PropTypes.bool,
  disabledDates: PropTypes.array,
  lomapaivat: PropTypes.array,
  dateTypes: PropTypes.object,
  groups: PropTypes.array,
  items: PropTypes.array,
  sectionAttributes: PropTypes.array,
  initialTab: PropTypes.number,
  returnFocusGroupId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  isAdmin: PropTypes.bool
};

export default TimelineModal