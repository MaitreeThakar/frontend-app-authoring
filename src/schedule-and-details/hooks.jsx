import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useIntl } from '@edx/frontend-platform/i18n';

import { RequestStatus } from '../data/constants';
import { getCourseTaxonomy, updateCourseTaxonomy } from '../generic/data/api';
import { getLoadingDetailsStatus, getLoadingSettingsStatus, getSavingStatus } from './data/selectors';
import { validateScheduleAndDetails, updateWithDefaultValues } from './utils';

const EMPTY_TAXONOMY = { domain: '', category: '', subCategory: '' };

const useLoadValuesPrompt = (
  courseId,
  fetchCourseDetailsQuery,
  fetchCourseSettingsQuery,
) => {
  const dispatch = useDispatch();
  const loadingDetailsStatus = useSelector(getLoadingDetailsStatus);
  const loadingSettingsStatus = useSelector(getLoadingSettingsStatus);
  const [showLoadFailedAlert, setShowLoadFailedAlert] = useState(false);

  useEffect(() => {
    dispatch(fetchCourseDetailsQuery(courseId));
    dispatch(fetchCourseSettingsQuery(courseId));
  }, [courseId]);

  useEffect(() => {
    if (loadingDetailsStatus === RequestStatus.FAILED || loadingSettingsStatus === RequestStatus.FAILED) {
      setShowLoadFailedAlert(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [loadingDetailsStatus, loadingSettingsStatus]);

  return {
    showLoadFailedAlert,
  };
};

const useSaveValuesPrompt = (
  courseId,
  updateDataQuery,
  canShowCertificateAvailableDateField,
  initialEditedData = {},
) => {
  const intl = useIntl();
  const dispatch = useDispatch();
  const savingStatus = useSelector(getSavingStatus);
  const [editedValues, setEditedValues] = useState(initialEditedData);
  const [showSuccessfulAlert, setShowSuccessfulAlert] = useState(false);
  const [showFailedAlert, setShowFailedAlert] = useState(false);
  const [showModifiedAlert, setShowModifiedAlert] = useState(false);
  const [isQueryPending, setIsQueryPending] = useState(false);
  const [isEditableState, setIsEditableState] = useState(false);
  const [errorFields, setErrorFields] = useState({});

  // Course taxonomy: the values shown in the dropdowns, and the last saved values.
  const [taxonomyValues, setTaxonomyValues] = useState(EMPTY_TAXONOMY);
  const [savedTaxonomy, setSavedTaxonomy] = useState(EMPTY_TAXONOMY);

  // Load the course's current taxonomy. A 404 means the course has none yet.
  useEffect(() => {
    getCourseTaxonomy(courseId)
      .then((taxonomy) => {
        const current = {
          domain: String(taxonomy.domain),
          category: String(taxonomy.category),
          subCategory: String(taxonomy.subCategory),
        };
        setSavedTaxonomy(current);
        setTaxonomyValues(current);
      })
      .catch(() => { });
  }, [courseId]);

  const isTaxonomyChanged = JSON.stringify(taxonomyValues) !== JSON.stringify(savedTaxonomy);
  const isTaxonomyIncomplete = isTaxonomyChanged
    && !(taxonomyValues.domain && taxonomyValues.category && taxonomyValues.subCategory);

  useEffect(() => {
    if (!isQueryPending && !isEditableState) {
      setEditedValues(initialEditedData);
    }
  }, [initialEditedData]);

  useEffect(() => {
    const errors = validateScheduleAndDetails(editedValues, canShowCertificateAvailableDateField, intl);
    setErrorFields(errors);
  }, [editedValues]);

  const handleValuesChange = (value, fieldName) => {
    setIsEditableState(true);
    setShowSuccessfulAlert(false);
    setShowFailedAlert(false);

    if (editedValues[fieldName] !== value) {
      setEditedValues((prevEditedValues) => ({
        ...prevEditedValues,
        [fieldName]: value || '',
      }));

      if (!showModifiedAlert) {
        setShowModifiedAlert(true);
      }
    }
  };

  // Called by the taxonomy section. Shows the page's "unsaved changes" bar.
  const handleTaxonomyChange = (nextTaxonomy) => {
    setIsEditableState(true);
    setShowSuccessfulAlert(false);
    setShowFailedAlert(false);
    setTaxonomyValues(nextTaxonomy);
    setShowModifiedAlert(true);
  };

  const handleResetValues = () => {
    setIsEditableState(false);
    setEditedValues(initialEditedData || {});
    setTaxonomyValues(savedTaxonomy);
    setShowModifiedAlert(false);
    setShowSuccessfulAlert(false);
    setShowFailedAlert(false);
  };

  const handleUpdateValues = () => {
    setIsQueryPending(true);
    setIsEditableState(false);
  };

  const handleInternetConnectionFailed = () => {
    setShowModifiedAlert(false);
    setShowSuccessfulAlert(false);
    setShowFailedAlert(false);
    setIsQueryPending(false);
  };

  const handleQueryProcessing = async () => {
    setShowSuccessfulAlert(false);
    setShowFailedAlert(false);

    // Save the taxonomy first. If it fails, stop here and keep the bar so the user can retry.
    if (isTaxonomyChanged) {
      try {
        await updateCourseTaxonomy(courseId, taxonomyValues);
        setSavedTaxonomy(taxonomyValues);
      } catch {
        setIsQueryPending(false);
        setIsEditableState(true);
        setShowFailedAlert(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    dispatch(updateDataQuery(courseId, updateWithDefaultValues(editedValues)));
  };

  useEffect(() => {
    if (savingStatus === RequestStatus.SUCCESSFUL) {
      setIsQueryPending(false);
      setShowSuccessfulAlert(true);
      setShowFailedAlert(false);
      setTimeout(() => setShowSuccessfulAlert(false), 15000);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (!isEditableState) {
        setShowModifiedAlert(false);
      }
    } else if (savingStatus === RequestStatus.FAILED) {
      setIsQueryPending(false);
      setShowSuccessfulAlert(false);
      setShowFailedAlert(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (!isEditableState) {
        setShowModifiedAlert(false);
      }
    }
  }, [savingStatus]);

  return {
    errorFields,
    savingStatus,
    editedValues,
    taxonomyValues,
    isQueryPending,
    isEditableState,
    isTaxonomyIncomplete,
    showModifiedAlert,
    showSuccessfulAlert,
    showFailedAlert,
    dispatch,
    setErrorFields,
    handleResetValues,
    handleValuesChange,
    handleTaxonomyChange,
    handleUpdateValues,
    handleQueryProcessing,
    handleInternetConnectionFailed,
  };
};

export { useLoadValuesPrompt, useSaveValuesPrompt };