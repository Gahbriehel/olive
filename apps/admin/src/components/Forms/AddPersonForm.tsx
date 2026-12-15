"use client";

import React from "react";
import { PersonForm, CreatePersonFormProps } from "./PersonForm";

export type AddPersonFormProps = Omit<CreatePersonFormProps, "initialValues">;

/**
 * @deprecated Use `PersonForm` directly instead.
 */
export const AddPersonForm: React.FC<AddPersonFormProps> = (props) => {
  return <PersonForm {...props} />;
};

export default AddPersonForm;
