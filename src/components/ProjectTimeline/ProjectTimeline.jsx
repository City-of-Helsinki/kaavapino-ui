import React, { useState, useEffect } from 'react'
import PropTypes from 'prop-types';
import { Notification } from 'hds-react'
import './ProjectTimeline.scss'
import { createMonths } from './helpers/createMonths'
import { createDeadlines } from './helpers/createDeadlines'
import { connect } from 'react-redux'
import { getProject, getProjectSuccessful } from '../../actions/projectActions'
import { findWeek } from './helpers/helpers'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import timeUtil from '../../utils/timeUtil'
import { shouldDeadlineBeVisible } from '../../utils/projectVisibilityUtils';

function ProjectTimeline(props) {
  const { deadlines, projectView, onhold, attribute_data } = props
  const { t } = useTranslation()
  const [showError, setShowError] = useState(false)
  const [drawMonths, setDrawMonths] = useState([])
  const [drawItems, setDrawItems] = useState([])
  const [columnCount, setColumnCount] = useState(65)
  const monthNames = {
    0: t('deadlines.months.jan'),
    1: t('deadlines.months.feb'),
    2: t('deadlines.months.mar'),
    3: t('deadlines.months.apr'),
    4: t('deadlines.months.may'),
    5: t('deadlines.months.jun'),
    6: t('deadlines.months.jul'),
    7: t('deadlines.months.aug'),
    8: t('deadlines.months.sep'),
    9: t('deadlines.months.oct'),
    10: t('deadlines.months.nov'),
    11: t('deadlines.months.dec')
  }
  useEffect(() => {
    const mergedDeadlines = mergeDeadlinesWithAttributes(deadlines, attribute_data)
    const filteredDeadlines = filterVisibleDeadlines(mergedDeadlines, attribute_data)
    if (!filteredDeadlines?.length) {
      setDrawItems([])
      setDrawMonths([])
      setColumnCount(0)
      return
    }
    if (!projectView) {
      const months = createMonths()
      const columns = createDrawMonths(months.months)
      setColumnCount(columns)
    }
    createTimelineItems(filteredDeadlines)
  }, [deadlines, attribute_data, projectView]);

  const filterVisibleDeadlines = (deadlineArray = [], attributeData = {}) => {
    const filtered = deadlineArray.filter(deadline =>
      shouldDeadlineBeVisible(
        deadline?.deadline?.attribute || deadline?.deadline?.name,
        deadline?.deadline?.deadlinegroup,
        attributeData
      )
    );
    return filtered;
  }

  const mergeDeadlinesWithAttributes = (deadlineArray = [], attributeData = {}) => {
    const sourceAttributes = attributeData || {}
    if (!deadlineArray.length || !Object.keys(sourceAttributes).length) {
      return deadlineArray
    }
    const merged = deadlineArray.map((deadline, index) => {
      const attributeKey = deadline?.deadline?.attribute || deadline?.deadline?.name
      if (!attributeKey) {
        return deadline
      }
      const attributeValue = sourceAttributes[attributeKey]
      if (!attributeValue || typeof attributeValue !== 'string') {
        return deadline
      }
      const normalizedValue = attributeValue.trim()
      if (!timeUtil.isDate(normalizedValue) || normalizedValue === deadline?.date) {
        return deadline
      }
      const updatedDeadline = {
        ...deadline,
        date: normalizedValue
      }
      return updatedDeadline
    })
    return merged
  }

  function createNowMarker(week, weeksInMonth = 5) {
    const normalizedWeek = Math.min(Math.max(week, 1), weeksInMonth)
    let nowMarker = []
    for (let i = 1; i <= weeksInMonth; i++) {
      if (i === normalizedWeek) {
        nowMarker.push(
          <div key={i} className="now-marker">
            <span>{t('deadlines.now')}</span>
          </div>
        )
      } else {
        nowMarker.push(<div key={i} className="now-marker-filler" />)
      }
    }
    return nowMarker
  }
  
  function createDrawMonths(months) {
    if (!months?.length) {
      setDrawMonths([])
      return 0
    }
    const drawableMonths = []
    const nowDate = dayjs()
    const nowKey = `${nowDate.year()}-${nowDate.month()}`
    let totalColumns = 0
    for (const monthData of months) {
      const weeks = monthData?.weeks || 5
      const date = dayjs()
        .year(monthData.year)
        .month(monthData.month)
        .date(1)
      totalColumns += weeks
      const showNowMarker = monthData.date === nowKey
      drawableMonths.push(
        <div
          key={`${monthData.date}-month`}
          className="timeline-month"
          style={{ gridColumn: `span ${weeks}` }}
        >
          {showNowMarker ? (
            <div
              className="timeline-now-month"
              style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}
            >
              {createNowMarker(findWeek(nowDate), weeks)}
            </div>
          ) : null}
          <span>{`${monthNames[date.month()]} ${date.year()}`}</span>
        </div>
      )
    }
    setDrawMonths([...drawableMonths])
    return totalColumns
  }
  function createDrawItem(monthDate, property, nextInnerEndDate=null) {
    const phaseEndpoint = monthDate[property]
    const buildDeadlineItem = (item, monthDate, styles, className, showDeadlineName) => {
      return (
        <div
          key={`${item.abbreviation}-${item.deadline_type[0]}-${monthDate.date}-${monthDate.week}`}
          style={styles}
          className={className}
        >
          {showDeadlineName && (
            <span className="deadline-name-over">
              {item.phase_name}
            </span>
          )}
          {monthDate.milestone && createMilestoneItem(monthDate, nextInnerEndDate)}
        </div>
      )
    }

    let baseClass = 'timeline-item'
    baseClass += phaseEndpoint.is_first ? ' first' : ''
    baseClass += phaseEndpoint.is_last ? ' last' : ''
    switch (phaseEndpoint.deadline_type[0]) {
      case 'phase_start': {
        // Fallback for phase_start that should have first (legacy behavior)
        let startClass = !phaseEndpoint.is_first && !phaseEndpoint.is_last ? 'timeline-item first' : baseClass
        return buildDeadlineItem(phaseEndpoint, monthDate, { background: phaseEndpoint.color_code }, startClass, true)
      }
      case 'mid_point': {
        const midPointStyles = { background: phaseEndpoint.color_code, borderTop: '1px solid $color-black-90' }
        const showDeadlineName = !!(phaseEndpoint.is_first && phaseEndpoint.phase_name)
        return buildDeadlineItem(phaseEndpoint, monthDate, midPointStyles, baseClass, showDeadlineName)
      }
      case 'phase_end': {
        const endItem = phaseEndpoint
        // Fallback for phase_end that should have last (legacy behavior)
        let endClass = !phaseEndpoint.is_first && !phaseEndpoint.is_last && !phaseEndpoint.not_last_end_point ? 
          'timeline-item last' : baseClass
        return buildDeadlineItem(endItem, monthDate, { background: endItem.color_code }, endClass, false)
      }
      case 'start_end_point':
        return buildDeadlineItem(phaseEndpoint, monthDate, { background: phaseEndpoint.color_code }, 'timeline-item first last', true)
      case 'past_start_point': {
        return buildDeadlineItem(phaseEndpoint, monthDate, { background: phaseEndpoint.color_code }, baseClass, true)
      }
      default:
        return null
    }
  }
  function createDrawItems(monthDates) {
    if (!monthDates?.length) {
      setDrawItems([])
      return
    }

    // Collect dashed end dates for nahtavilla/esilla display
    const innerEndDates = monthDates.filter(md => md.milestone_types?.includes('inner_end'))
    const drawableItems = []
    for (let i = 0; i < monthDates.length; i++) {
      const monthDate = monthDates[i]
      if (monthDate.milestone_types?.includes('inner_end')) innerEndDates.shift()
      const nextInnerEndDate = innerEndDates[0]?.milestoneDate ? dayjs(innerEndDates[0].milestoneDate) : null;
      let rendered = false
      for (const property in monthDate) {
        if (Array.isArray(monthDate[property].deadline_type)) {
          drawableItems.push(createDrawItem(monthDate, property, nextInnerEndDate))
          rendered = true
          break
        }
      }
      if (!rendered) {
        drawableItems.push(
          <div className="timeline-item" key={`space-${i}`} style={{ border: "none" }}/>
        )
      }
    }
    setDrawItems([...drawableItems])
  }
  function createMilestoneItem(monthDate, nextInnerEndDate=null) {
    if (!monthDate) {
      return null;
    }
    const date = dayjs(monthDate.milestoneDate);
    let showMessage = null;
    let milestoneType = [];
    let listKey = 0;
    const phaseName = monthDate.milestone_phase_name ?? monthDate.midpoint?.phase_name
    const square_color = phaseName === "Tarkistettu ehdotus" ? "white" : "black";
    monthDate.milestone_types.forEach(milestone_type => {
      switch (milestone_type) {
        case 'dashed_start':
          if (monthDate.milestone_types.includes('milestone')) {
            showMessage = (
              <div className="milestone-message">
                <span className="milestone-message-date">{`${date.date()}.${date.month() + 1}`}</span>
                <span className="milestone-message-label">{t('deadlines.deadline-label')}</span>
              </div>
            );
          }
          milestoneType.push(
            <div key={listKey++} className={`milestone-icon square ${square_color}`} />,
            <div key={listKey++} className={`milestone-icon square second ${square_color}`} />
          );
          break;
        case 'dashed_mid':
          milestoneType.push(
            <div key={listKey++} className={`milestone-icon square ${square_color}`} />,
          );
          break;
        case 'dashed_end':
          if (monthDate.milestone_types.includes('milestone')) {
            showMessage = (
              <div
                className={`milestone-message ${monthDate.milestone_space < 6 ? 'under' : ''}`}
              >
                <span className="milestone-message-date">{`${date.date()}.${date.month() + 1}`}</span>
                <span className="milestone-message-label">{t('deadlines.kylk-message')}</span>
              </div>
            );
            milestoneType.push(
              <div key={listKey++} className="milestone-icon sphere black" />
            );
          } else {
            let dateRangeString = `${date.date()}.${date.month() + 1}`;
            if (nextInnerEndDate) dateRangeString += `-${nextInnerEndDate.date()}.${nextInnerEndDate.month() + 1}`;
            const labelKey = `deadlines.${phaseName === "Ehdotus" ? 'proposal-shown' : 'shown'}`
            showMessage = (
              <div
                className={`milestone-message ${monthDate.milestone_space < 6 ? 'under' : ''
                  }`}
              >
                <span className="milestone-message-date">{dateRangeString}</span>
                <span className="milestone-message-label">{t(labelKey)}</span>
              </div>
            );
            milestoneType.push(
              <div key={listKey++} className="milestone-icon square white" />
            );
          }
          break;
        case 'inner_start':
          milestoneType.push(
            <div key={listKey++} className="milestone-icon inner start white" />
          );
          break;
        case 'inner_mid':
          milestoneType.push(
            <div key={listKey++} className="milestone-icon inner white" />
          );
          break;
        case 'inner_end':
          milestoneType.push(
            <div key={listKey++} className="milestone-icon inner end white" />
          );
          break;
        case 'milestone':
          milestoneType.push(
            <div key={listKey++} className="milestone-icon sphere white" />
          );
          break;
        default:
          break;
      }
    });
    return (
      <span className="deadline-milestone">
        {milestoneType}
        {showMessage}
      </span>
    );
  }

  function createTimelineItems(timelineDeadlines) {
    if (!timelineDeadlines?.[0]?.date) {
      setShowError(true);
    }
    const months = createMonths()
    const deadlineArray = createDeadlines(timelineDeadlines, months.months)
    if (deadlineArray.error) {
      for (let dl of timelineDeadlines) {
        if (dl?.is_under_min_distance_next || dl?.is_under_min_distance_previous || dl?.out_of_sync) {
          console.warn("Deadline error:",dl);
        }
      }
      setShowError(true);
    }
    else {
      setShowError(false);
    }
    const columnsFromMonths = createDrawMonths(months.months)
    const columns = columnsFromMonths || months.totalWeeks
    const resolvedColumns = columns || (deadlineArray.deadlines ? deadlineArray.deadlines.length : 0)
    setColumnCount(resolvedColumns)
    createDrawItems(deadlineArray.deadlines)
  }
  const errorClass = drawItems.length === 0 ? 'timeline-error-no-items' : 'timeline-error';
  const containerClass =
    onhold || showError
      ? 'timeline-graph-container hide-background'
      : 'timeline-graph-container';
    return (
    <div className={containerClass}>
      {onhold ? (
        <Notification className='timeline-onhold-message' type='alert' label={t('deadlines.project-stopped')}>
          <p>{t('deadlines.project-stopped-text')}</p>
        </Notification>
      ) : null}
      {showError && !onhold ? (
        <Notification className='timeline-error-message' type='error' label={t('deadlines.timeline-error')}>
          <p>{t('deadlines.timeline-error-text')}</p>
        </Notification>
      ) : null}
      <div
        className={`timeline-item-container ${showError ? errorClass : ''}`}
        style={{ gridTemplateColumns: `repeat(${Math.max(columnCount, 1)}, 1fr)` }}
      >
        {drawItems}
      </div>
      <div
        className={`timeline-months ${showError ? errorClass : ''}`}
        style={{ gridTemplateColumns: `repeat(${Math.max(columnCount, 1)}, 1fr)` }}
      >
        {drawMonths}
      </div>
    </div>
  )
}

const mapDispatchToProps = {
  getProject,
  getProjectSuccessful
}


ProjectTimeline.propTypes= {
  deadlines: PropTypes.array,
  projectView: PropTypes.bool,
  onhold: PropTypes.bool,
  attribute_data: PropTypes.object,
}

export default connect(null, mapDispatchToProps)(ProjectTimeline)
