import { useAccounts } from "../../hooks/useAccounts";
import { CheckboxRow } from "./CheckboxRow";
import { FilterMenu } from "./FilterMenu";
import { summarizeSelection, toggle } from "./selection";

interface AccountFilterProps {
  values: string[];
  onChange: (values: string[]) => void;
}

export function AccountFilter({ values, onChange }: AccountFilterProps) {
  const { accountOptions } = useAccounts();

  return (
    <FilterMenu
      title="Accounts"
      {...summarizeSelection(values, "accounts", accountOptions)}
    >
      {() => (
        <>
          <CheckboxRow
            label="All accounts"
            checked={values.length === 0}
            onChange={() => onChange([])}
          />
          {accountOptions.map((option) => (
            <CheckboxRow
              key={option.value}
              label={option.label}
              checked={values.includes(option.value)}
              onChange={() => onChange(toggle(values, [option.value]))}
            />
          ))}
        </>
      )}
    </FilterMenu>
  );
}
