import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Form } from '@openedx/paragon';

import SectionSubHeader from '../../generic/section-sub-header';
import { getCategories, getDomains, getSubcategories } from '../../generic/data/api';

const TaxonomySection = ({ values, onChange, isEditable }) => {
    const [domains, setDomains] = useState([]);
    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);

    // Load the list of domains once.
    useEffect(() => {
        getDomains().then(setDomains).catch(() => setDomains([]));
    }, []);

    // Load the categories of the selected domain.
    useEffect(() => {
        if (!values.domain) {
            setCategories([]);
            return;
        }
        getCategories(Number(values.domain))
            .then(setCategories)
            .catch(() => setCategories([]));
    }, [values.domain]);

    // Load the sub categories of the selected category.
    useEffect(() => {
        if (!values.category) {
            setSubcategories([]);
            return;
        }
        getSubcategories(Number(values.category))
            .then(setSubcategories)
            .catch(() => setSubcategories([]));
    }, [values.category]);

    // Changing a parent clears its children. This is done here, not in an effect,
    // so the saved values are not wiped when the page first loads.
    const handleDomain = (e) => onChange({ domain: e.target.value, category: '', subCategory: '' });
    const handleCategory = (e) => onChange({ ...values, category: e.target.value, subCategory: '' });
    const handleSubcategory = (e) => onChange({ ...values, subCategory: e.target.value });

    const renderSelect = (label, name, value, options, handler, disabled) => (
        <Form.Group className="form-group-custom">
            <Form.Label>{label}</Form.Label>
            <Form.Control
                as="select"
                name={name}
                value={value}
                onChange={handler}
                disabled={disabled}
            >
                <option value="">{`Select ${label.toLowerCase()}`}</option>
                {options.map((option) => (
                    <option key={option.id} value={option.id}>
                        {option.name}
                    </option>
                ))}
            </Form.Control>
        </Form.Group>
    );

    return (
        <section className="section-container taxonomy-section">
            <SectionSubHeader
                title="Course taxonomy"
                description="The domain, category and sub category this course belongs to."
            />
            {renderSelect('Domain', 'domain', values.domain, domains, handleDomain, !isEditable)}
            {renderSelect(
                'Category',
                'category',
                values.category,
                categories,
                handleCategory,
                !isEditable || !values.domain,
            )}
            {renderSelect(
                'Sub category',
                'subCategory',
                values.subCategory,
                subcategories,
                handleSubcategory,
                !isEditable || !values.category,
            )}
        </section>
    );
};

TaxonomySection.defaultProps = {
    isEditable: true,
};

TaxonomySection.propTypes = {
    values: PropTypes.shape({
        domain: PropTypes.string,
        category: PropTypes.string,
        subCategory: PropTypes.string,
    }).isRequired,
    onChange: PropTypes.func.isRequired,
    isEditable: PropTypes.bool,
};

export default TaxonomySection;